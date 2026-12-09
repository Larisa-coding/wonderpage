import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../server/app";
import { memoryBlobStore } from "../server/memory-store";
import { openDatabase } from "../server/sqlite";
import { attachSite, siteFile } from "../server/static";
import { migrateAndSeed } from "../shared/seed";

const closers: Array<() => void> = [];

afterEach(() => {
  while (closers.length) closers.pop()?.();
});

async function makeApp() {
  const dir = mkdtempSync(join(tmpdir(), "wp-static-"));
  const db = openDatabase(join(dir, "t.db"));
  await migrateAndSeed(db, "2026-12-09T03:00:00.000Z");
  const app = createApp({
    db,
    files: memoryBlobStore(),
    now: () => new Date("2026-12-09T03:00:00.000Z"),
    secureCookies: false,
    getIp: () => "203.0.113.10",
    env: {
      adminPassword: "test-only-password",
      publicSiteUrl: "http://127.0.0.1:5173",
      seedContacts: { telegram: "wonderpage", vk: "", email: "", phone: "" },
    },
  });
  closers.push(() => {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  return { app, dir };
}

describe("site files", () => {
  it("keeps a request inside the dist directory", () => {
    const root = "/tmp/wonderpage-dist";
    expect(siteFile(root, "/../../etc/passwd")).toBe("forbidden");
    expect(siteFile(root, "/%2e%2e/%2e%2e/etc/passwd")).toBe("forbidden");
  });

  it("serves the built pages and leaves the API alone", async () => {
    const { app, dir } = await makeApp();
    const dist = join(dir, "dist");
    mkdirSync(join(dist, "assets"), { recursive: true });
    writeFileSync(join(dist, "index.html"), "<!doctype html><title>WonderPage</title>");
    writeFileSync(join(dist, "assets", "app.js"), "console.log(1)");
    expect(attachSite(app, dist)).toBe(true);

    const home = await app.request("http://127.0.0.1/catalog");
    expect(home.status).toBe(200);
    expect(home.headers.get("content-type")).toContain("text/html");
    expect(await home.text()).toContain("WonderPage");

    const asset = await app.request("http://127.0.0.1/assets/app.js");
    expect(asset.status).toBe(200);
    expect(await asset.text()).toContain("console.log");

    const missing = await app.request("http://127.0.0.1/assets/missing.js");
    expect(missing.status).toBe(404);

    const health = await app.request("http://127.0.0.1/api/health");
    expect(health.status).toBe(200);
    expect(await health.json()).toMatchObject({ ok: true });
  });
});
