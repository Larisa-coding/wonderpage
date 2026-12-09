import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { memoryBlobStore } from "../server/memory-store";
import { openDatabase } from "../server/sqlite";
import { orderCreatedSchema, publicConfigSchema } from "../shared/public";
import { migrateAndSeed } from "../shared/seed";
import { seedProducts } from "../shared/catalog";

const closers: Array<() => void> = [];

afterEach(() => {
  while (closers.length) closers.pop()?.();
});

async function makeApp(password: string | null = "test-only-password") {
  const dir = mkdtempSync(join(tmpdir(), "wp-"));
  const dbPath = join(dir, "t.db");
  const db = openDatabase(dbPath);
  await migrateAndSeed(db, "2026-12-09T03:00:00.000Z");
  const files = memoryBlobStore();
  const app = createApp({
    db,
    files,
    now: () => new Date("2026-12-09T03:00:00.000Z"),
    secureCookies: false,
    getIp: (c) => c.req.header("x-test-ip") ?? "203.0.113.10",
    env: {
      adminPassword: password ?? undefined,
      publicSiteUrl: "http://127.0.0.1:5173",
      seedContacts: { telegram: "wonderpage", vk: "", email: "", phone: "" },
    },
  });
  closers.push(() => {
    try {
      db.close();
    } catch {
      /* The persistence test closes the handle before reopen. */
    }
    rmSync(dir, { recursive: true, force: true });
  });
  return { app, db, files, dbPath, dir };
}

function cookies(res: Response): string {
  return res.headers
    .getSetCookie()
    .map((line) => line.split(";")[0])
    .join("; ");
}

function csrfOf(res: Response): string {
  const line = res.headers.getSetCookie().find((item) => item.startsWith("wp_csrf="));
  return line?.split(";")[0]?.slice("wp_csrf=".length) ?? "";
}

async function login(app: ReturnType<typeof createApp>, password = "test-only-password", ip = "203.0.113.10") {
  const res = await app.request("/api/admin/login", {
    method: "POST",
    headers: { "content-type": "application/json", "x-test-ip": ip },
    body: JSON.stringify({ password }),
  });
  return { res, cookie: cookies(res), csrf: csrfOf(res) };
}

function orderBody(overrides: Record<string, unknown> = {}) {
  return {
    buyerName: "Мария Соколова",
    contactType: "telegram",
    contactValue: "@maria_s",
    productId: "novogodnee-priklyuchenie",
    recipientName: "Алина",
    desiredDate: "2026-12-24",
    comment: "Тёплый тон, без спешки",
    greetingText: "",
    wishes: "",
    addonIds: ["rush"],
    questionnaire: { kind: "close", relation: "подруга", memories: "поездка" },
    hp: "",
    ...overrides,
  };
}

const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));

describe("api", () => {
  it("serves health, prices and no payment requisites", async () => {
    const { app } = await makeApp();
    const health = await app.request("/api/health");
    expect(health.status).toBe(200);
    expect(health.headers.get("x-content-type-options")).toBe("nosniff");
    const config = publicConfigSchema.parse(await (await app.request("/api/config")).json());
    expect(config.payment).toBeNull();
    expect(config.products.find((item) => item.id === "pismo-ded-moroz")?.priceRub).toBe(990);
    expect(config.products.find((item) => item.id === "korporativnyj-kvest")?.priceFrom).toBe(true);
    expect(JSON.stringify(config)).not.toContain("test-only-password");
    expect(config.reviews).toEqual([]);
    const robots = await (await app.request("/robots.txt")).text();
    expect(robots).toContain("Disallow: /p/");
    const sitemap = await (await app.request("/sitemap.xml")).text();
    expect(sitemap).toContain("/kids");
    expect(sitemap).not.toContain("/admin");
    expect(sitemap).not.toContain("/p/");
  });

  it("persists an order in sqlite and does not mark it paid", async () => {
    const first = await makeApp();
    const created = await first.app.request("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(orderBody()),
    });
    expect(created.status).toBe(201);
    const payload = orderCreatedSchema.parse(await created.json());
    expect(payload.order.priceRub).toBe(1990 + 1990);
    expect(payload.order.priceIsFrom).toBe(false);
    expect(payload.order.id.startsWith("WP-2026-")).toBe(true);
    const status = await first.app.request(`/api/orders/${payload.order.id}/status`, { headers: { "x-upload-token": payload.order.uploadToken } });
    const statusBody = (await status.json()) as { order: { paymentStatus: string; contactValue?: string; questionnaire?: unknown } };
    expect(statusBody.order.paymentStatus).toBe("awaiting_agreement");
    expect(statusBody.order.contactValue).toBeUndefined();
    expect(statusBody.order.questionnaire).toBeUndefined();
    const denied = await first.app.request(`/api/admin/orders/${payload.order.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ paymentStatus: "paid" }),
    });
    expect(denied.status).toBe(401);
    first.db.close();
    const reopened = openDatabase(first.dbPath);
    const row = await reopened.get(`SELECT payment_status, price_rub FROM orders WHERE id = ?`, [payload.order.id]);
    reopened.close();
    expect(row?.payment_status).toBe("awaiting_agreement");
    expect(row?.price_rub).toBe(3980);
  });

  it("rejects a child order without a parent confirmation and a bad file", async () => {
    const { app } = await makeApp();
    const bad = await app.request("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(orderBody({
        productId: "pismo-ded-moroz",
        recipientName: "Мира",
        questionnaire: { kind: "kids", age: "7", interests: "лисы", parentConfirmed: false },
      })),
    });
    expect(bad.status).toBe(400);
    const count = await app.request("/api/admin/orders");
    expect(count.status).toBe(401);

    const ok = await app.request("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(orderBody({
        productId: "pismo-ded-moroz",
        recipientName: "Мира",
        questionnaire: { kind: "kids", age: "7", interests: "лисы и рисунок", parentConfirmed: true },
      })),
    });
    const payload = orderCreatedSchema.parse(await ok.json());
    const form = new FormData();
    form.set("role", "photo");
    form.set("file", new File([Uint8Array.from([0x4d, 0x5a, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])], "photo.png", { type: "image/png" }));
    const rejected = await app.request(`/api/orders/${payload.order.id}/files`, {
      method: "POST",
      headers: { "x-upload-token": payload.order.uploadToken },
      body: form,
    });
    expect(rejected.status).toBe(400);
    const good = new FormData();
    good.set("role", "photo");
    good.set("file", new File([png], "dot.png", { type: "image/png" }));
    const saved = await app.request(`/api/orders/${payload.order.id}/files`, {
      method: "POST",
      headers: { "x-upload-token": payload.order.uploadToken },
      body: good,
    });
    expect(saved.status).toBe(201);
  });

  it("requires the admin password, csrf, and a real paid mark before a certificate", async () => {
    const unconfigured = await makeApp(null);
    expect((await unconfigured.app.request("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: "secret" }) })).status).toBe(503);

    const { app } = await makeApp();
    expect((await login(app, "nope")).res.status).toBe(401);
    const session = await login(app);
    expect(session.res.status).toBe(200);
    expect(session.csrf).not.toBe("");
    const noCsrf = await app.request("/api/admin/products/volshebnaya-otkrytka", {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie: session.cookie },
      body: JSON.stringify({ name: "X", description: "Y", priceRub: 1, priceFrom: false, composition: ["A"], popular: false, enabled: true }),
    });
    expect(noCsrf.status).toBe(403);

    const created = orderCreatedSchema.parse(await (await app.request("/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(orderBody()) })).json());
    const headers = { "content-type": "application/json", cookie: session.cookie, "x-csrf-token": session.csrf };
    const unpaid = await app.request(`/api/admin/orders/${created.order.id}/certificate`, { method: "POST", headers, body: JSON.stringify({ note: "На открытку" }) });
    expect(unpaid.status).toBe(409);
    const paid = await app.request(`/api/admin/orders/${created.order.id}`, { method: "PATCH", headers, body: JSON.stringify({ paymentStatus: "paid" }) });
    expect(paid.status).toBe(200);
    const certificate = await app.request(`/api/admin/orders/${created.order.id}/certificate`, { method: "POST", headers, body: JSON.stringify({ note: "На открытку, активируем вручную" }) });
    expect(certificate.status).toBe(201);
    const body = (await certificate.json()) as { pageId: string };
    const page = await app.request(`/api/p/${body.pageId}`);
    expect(page.status).toBe(200);
    const listed = await app.request("/api/admin/orders?q=' OR 1=1 --", { headers: { cookie: session.cookie } });
    expect(listed.status).toBe(200);
  });

  it("hides drafts and expired pages without leaking the story", async () => {
    const { app, db } = await makeApp();
    const session = await login(app);
    const headers = { "content-type": "application/json", cookie: session.cookie, "x-csrf-token": session.csrf };
    const draft = await app.request("/api/admin/pages", {
      method: "POST",
      headers,
      body: JSON.stringify({
        data: {
          template: "romantic-gift",
          recipient: { name: "Алина" },
          content: { title: "Для тебя", message: "Секретная история про маяк" },
          settings: { retentionDays: 30, snow: true },
        },
      }),
    });
    expect(draft.status).toBe(201);
    const page = (await draft.json()) as { page: { id: string } };
    const hidden = await app.request(`/api/p/${page.page.id}`);
    expect(hidden.status).toBe(404);
    const hiddenBody = await hidden.json() as { message: string };
    expect(hiddenBody.message).not.toContain("маяк");
    const published = await app.request(`/api/admin/pages/${page.page.id}/publish`, { method: "POST", headers });
    expect(published.status).toBe(200);
    expect((await app.request(`/api/p/${page.page.id}`)).status).toBe(200);
    await db.run(`UPDATE gift_pages SET expires_at = ? WHERE id = ?`, ["2026-12-01T00:00:00.000Z", page.page.id]);
    const expired = await app.request(`/api/p/${page.page.id}`);
    expect(expired.status).toBe(404);
    expect(await expired.json()).toMatchObject({ reason: "expired" });
    const extended = await app.request(`/api/admin/pages/${page.page.id}/extend`, { method: "POST", headers, body: JSON.stringify({ days: 30 }) });
    expect(extended.status).toBe(200);
    expect((await app.request(`/api/p/${page.page.id}`)).status).toBe(200);
  });

  it("uses the edited database price instead of the seed", async () => {
    const { app } = await makeApp();
    const session = await login(app);
    const headers = { "content-type": "application/json", cookie: session.cookie, "x-csrf-token": session.csrf };
    const product = seedProducts.find((item) => item.id === "volshebnaya-otkrytka");
    if (!product) throw new Error("missing");
    const updated = await app.request("/api/admin/products/volshebnaya-otkrytka", {
      method: "PATCH",
      headers,
      body: JSON.stringify({ ...product, priceRub: 1290, composition: product.composition }),
    });
    expect(updated.status).toBe(200);
    const config = publicConfigSchema.parse(await (await app.request("/api/config")).json());
    expect(config.products.find((item) => item.id === "volshebnaya-otkrytka")?.priceRub).toBe(1290);
  });

  it("rate limits repeated login failures per address", async () => {
    const { app } = await makeApp();
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const res = await app.request("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json", "x-test-ip": "198.51.100.8" },
        body: JSON.stringify({ password: "wrong-password" }),
      });
      expect(res.status).toBe(401);
    }
    const blocked = await app.request("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json", "x-test-ip": "198.51.100.8" },
      body: JSON.stringify({ password: "wrong-password" }),
    });
    expect(blocked.status).toBe(429);
    const other = await login(app, "test-only-password", "198.51.100.9");
    expect(other.res.status).toBe(200);
  });
});
