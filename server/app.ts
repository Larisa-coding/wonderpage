import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import { robotsTxt, sitemapXml } from "../shared/seo";
import { safeFilename } from "../shared/security";
import { csrfOk, login, logout, readSession } from "./auth";
import { adminSettings, listAddons, listProducts, listTemplates, publicConfig, saveSettings, stats, updateAddon, updateProduct } from "./catalog";
import type { AppDeps } from "./deps";
import { HttpError } from "./http";
import { readJson, readUpload } from "./http";
import {
  addOrderFile,
  createOrder,
  deleteOrder,
  getOrder,
  listOrders,
  orderStatus,
  readOrderFile,
  updateOrder,
} from "./orders";
import {
  addPageMedia,
  attachOrderFile,
  createPage,
  deletePage,
  expiringPages,
  extendPage,
  getPage,
  issueCertificate,
  listPages,
  publicPage,
  publishPage,
  readPageMedia,
  setPageStatus,
  unavailableCopy,
  updatePage,
} from "./pages";

type AppContext = Context<{ Variables: { ip: string } }>;
const WEEK = 60 * 60 * 24 * 7;

export function createApp(deps: AppDeps) {
  const app = new Hono<{ Variables: { ip: string } }>();

  app.use("*", async (c, next) => {
    c.set("ip", deps.getIp(c));
    await next();
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "no-referrer");
    c.header("X-Frame-Options", "SAMEORIGIN");
    c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (c.req.path.startsWith("/api")) c.header("Cache-Control", "no-store");
  });

  app.onError((error, c) => {
    console.error(error);
    return c.json({ error: "server", message: "Внутренняя ошибка сервера. Если это была заявка, она могла не сохраниться." }, 500);
  });

  app.get("/api/health", (c) => c.json({ ok: true, db: true, adminConfigured: Boolean(deps.env.adminPassword?.trim()) }));
  app.get("/api/config", (c) => guard(c, async () => c.json(await publicConfig(deps))));
  const originOf = (c: AppContext) => deps.env.publicSiteUrl || new URL(c.req.url).origin;
  app.get("/sitemap.xml", (c) => c.text(sitemapXml(originOf(c)), 200, { "Content-Type": "application/xml; charset=utf-8" }));
  app.get("/robots.txt", (c) => c.text(robotsTxt(originOf(c)), 200, { "Content-Type": "text/plain; charset=utf-8" }));

  app.post("/api/orders", (c) => guard(c, async () => c.json({ order: await createOrder(deps, await readJson(c)) }, 201)));
  app.post("/api/orders/:id/files", (c) =>
    guard(c, async () => {
      const file = await readUpload(c);
      const saved = await addOrderFile(deps, c.req.param("id"), c.req.header("x-upload-token"), file, false);
      return c.json({ file: saved }, 201);
    }),
  );
  app.get("/api/orders/:id/status", (c) => guard(c, async () => c.json({ order: await orderStatus(deps, c.req.param("id"), c.req.header("x-upload-token")) })));
  app.get("/api/p/:id", (c) =>
    guard(c, async () => {
      const result = await publicPage(deps, c.req.param("id"));
      if (!result.ok) return c.json({ error: "unavailable", reason: result.reason, message: unavailableCopy(result.reason) }, 404);
      return c.json({ page: result.page });
    }),
  );
  app.get("/api/p/:id/media/:mediaId", (c) =>
    guard(c, async () => {
      const file = await readPageMedia(deps, c.req.param("id"), c.req.param("mediaId"), false);
      return fileResponse(c, file.bytes, file.mime, "photo", true);
    }),
  );

  app.use("/api/admin/*", async (c, next) => {
    if (c.req.path === "/api/admin/login" && c.req.method === "POST") {
      await next();
      return;
    }
    const session = await readSession(deps.db, getCookie(c, "wp_session"), deps.now());
    if (!session) return c.json({ error: "unauthorized", message: "Нужен вход." }, 401);
    if (c.req.method !== "GET" && c.req.method !== "HEAD") {
      const header = c.req.header("x-csrf-token") ?? "";
      const cookie = getCookie(c, "wp_csrf") ?? "";
      if (!csrfOk(header, cookie, session)) {
        return c.json({ error: "csrf", message: "Сессия устарела. Обновите страницу и войдите снова." }, 403);
      }
    }
    await next();
  });

  app.post("/api/admin/login", (c) =>
    guard(c, async () => {
      const body = z.object({ password: z.string().max(200) }).safeParse(await readJson(c));
      if (!body.success) throw new HttpError(400, "validation", "Введите пароль.");
      const session = await login(deps, c.get("ip"), body.data.password);
      const base = { path: "/", secure: deps.secureCookies, sameSite: "Lax" as const };
      setCookie(c, "wp_session", session.id, { ...base, httpOnly: true, maxAge: WEEK });
      setCookie(c, "wp_csrf", session.csrfToken, { ...base, httpOnly: false, maxAge: WEEK });
      return c.json({ ok: true });
    }),
  );
  app.post("/api/admin/logout", (c) =>
    guard(c, async () => {
      await logout(deps.db, getCookie(c, "wp_session"));
      const base = { path: "/", secure: deps.secureCookies, sameSite: "Lax" as const };
      deleteCookie(c, "wp_session", base);
      deleteCookie(c, "wp_csrf", base);
      return c.json({ ok: true });
    }),
  );
  app.get("/api/admin/me", (c) => c.json({ ok: true }));
  app.get("/api/admin/stats", (c) => guard(c, async () => c.json(await stats(deps))));
  app.get("/api/admin/templates", (c) => guard(c, async () => c.json({ templates: await listTemplates(deps.db) })));
  app.get("/api/admin/expiring", (c) => guard(c, async () => c.json({ pages: await expiringPages(deps, Number(c.req.query("within") || 14) || 14) })));
  app.get("/api/admin/orders", (c) =>
    guard(c, async () =>
      c.json({
        orders: await listOrders(deps, {
          q: c.req.query("q"),
          fulfillment: c.req.query("fulfillment"),
          payment: c.req.query("payment"),
          sort: c.req.query("sort"),
        }),
      }),
    ),
  );
  app.get("/api/admin/orders/:id", (c) => guard(c, async () => c.json({ order: await getOrder(deps, c.req.param("id")) })));
  app.patch("/api/admin/orders/:id", (c) => guard(c, async () => c.json({ order: await updateOrder(deps, c.req.param("id"), await readJson(c)) })));
  app.delete("/api/admin/orders/:id", (c) =>
    guard(c, async () => {
      await deleteOrder(deps, c.req.param("id"));
      return c.json({ ok: true });
    }),
  );
  app.post("/api/admin/orders/:id/files", (c) =>
    guard(c, async () => {
      const file = await readUpload(c);
      return c.json({ file: await addOrderFile(deps, c.req.param("id"), undefined, file, true) }, 201);
    }),
  );
  app.get("/api/admin/files/:fileId", (c) =>
    guard(c, async () => {
      const file = await readOrderFile(deps, c.req.param("fileId"));
      return fileResponse(c, file.bytes, file.mime, file.name, false);
    }),
  );
  app.post("/api/admin/orders/:id/certificate", (c) =>
    guard(c, async () => c.json(await issueCertificate(deps, c.req.param("id"), await readJson(c)), 201)),
  );
  app.get("/api/admin/pages", (c) => guard(c, async () => c.json({ pages: await listPages(deps) })));
  app.post("/api/admin/pages", (c) => guard(c, async () => c.json({ page: await createPage(deps, await readJson(c)) }, 201)));
  app.get("/api/admin/pages/:id", (c) => guard(c, async () => c.json({ page: await getPage(deps, c.req.param("id")) })));
  app.patch("/api/admin/pages/:id", (c) => guard(c, async () => c.json({ page: await updatePage(deps, c.req.param("id"), await readJson(c)) })));
  app.post("/api/admin/pages/:id/publish", (c) => guard(c, async () => c.json({ page: await publishPage(deps, c.req.param("id")) })));
  app.post("/api/admin/pages/:id/hide", (c) => guard(c, async () => c.json({ page: await setPageStatus(deps, c.req.param("id"), "hidden") })));
  app.post("/api/admin/pages/:id/archive", (c) => guard(c, async () => c.json({ page: await setPageStatus(deps, c.req.param("id"), "archived") })));
  app.post("/api/admin/pages/:id/restore", (c) => guard(c, async () => c.json({ page: await setPageStatus(deps, c.req.param("id"), "draft") })));
  app.post("/api/admin/pages/:id/extend", (c) =>
    guard(c, async () => {
      const body = z.object({ days: z.number() }).safeParse(await readJson(c));
      if (!body.success) throw new HttpError(400, "validation", "Укажите срок.");
      return c.json({ page: await extendPage(deps, c.req.param("id"), body.data.days) });
    }),
  );
  app.delete("/api/admin/pages/:id", (c) =>
    guard(c, async () => {
      await deletePage(deps, c.req.param("id"));
      return c.json({ ok: true });
    }),
  );
  app.post("/api/admin/pages/:id/media", (c) =>
    guard(c, async () => {
      const file = await readUpload(c);
      return c.json({ media: await addPageMedia(deps, c.req.param("id"), file) }, 201);
    }),
  );
  app.post("/api/admin/pages/:id/attach", (c) =>
    guard(c, async () => {
      const body = z.object({ orderFileId: z.string() }).safeParse(await readJson(c));
      if (!body.success) throw new HttpError(400, "validation", "Не выбран файл заявки.");
      return c.json({ media: await attachOrderFile(deps, c.req.param("id"), body.data.orderFileId) }, 201);
    }),
  );
  app.get("/api/admin/pages/:id/media/:mediaId", (c) =>
    guard(c, async () => {
      const file = await readPageMedia(deps, c.req.param("id"), c.req.param("mediaId"), true);
      return fileResponse(c, file.bytes, file.mime, "photo", true);
    }),
  );
  app.get("/api/admin/products", (c) =>
    guard(c, async () => c.json({ products: await listProducts(deps.db, true), addons: await listAddons(deps.db, true) })),
  );
  app.patch("/api/admin/products/:id", (c) => guard(c, async () => c.json({ product: await updateProduct(deps, c.req.param("id"), await readJson(c)) })));
  app.patch("/api/admin/addons/:id", (c) => guard(c, async () => c.json({ addon: await updateAddon(deps, c.req.param("id"), await readJson(c)) })));
  app.get("/api/admin/settings", (c) => guard(c, async () => c.json({ settings: await adminSettings(deps) })));
  app.put("/api/admin/settings", (c) => guard(c, async () => c.json({ settings: await saveSettings(deps, await readJson(c)) })));

  app.notFound((c) => c.json({ error: "not_found", message: "Не найдено." }, 404));
  return app;
}

function guard(c: AppContext, fn: () => Promise<Response>): Promise<Response> {
  return fn().catch((error: unknown) => {
    if (error instanceof HttpError) {
      return c.json({ error: error.code, message: error.message, fields: error.fields ?? null }, error.status);
    }
    console.error(error);
    return c.json({ error: "server", message: "Внутренняя ошибка сервера. Если это была заявка, она могла не сохраниться." }, 500);
  });
}

function fileResponse(c: AppContext, bytes: Uint8Array, mime: string, name: string, inline: boolean): Response {
  const safe = safeFilename(name).replaceAll('"', "");
  const disposition = `${inline ? "inline" : "attachment"}; filename="${safe}"; filename*=UTF-8''${encodeURIComponent(safe)}`;
  return c.body(new Blob([bytes], { type: mime }), 200, {
    "Content-Type": mime,
    "Content-Disposition": disposition,
    "Cache-Control": "private, max-age=3600",
  });
}
