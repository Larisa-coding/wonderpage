import type { Context } from "hono";
import { createApp } from "../server/app";
import type { BlobStore, Db, SqlParam } from "../shared/db";
import { applySeo } from "../shared/seo";
import { migrateAndSeed } from "../shared/seed";

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  FILES?: R2Bucket;
  ADMIN_PASSWORD?: string;
  PUBLIC_SITE_URL?: string;
  TELEGRAM_CONTACT?: string;
  VK_CONTACT?: string;
  EMAIL_CONTACT?: string;
  PHONE_CONTACT?: string;
}

const CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self'",
].join("; ");

function d1Adapter(database: D1Database): Db {
  const statement = (sql: string, params: SqlParam[] = []) => {
    const prepared = database.prepare(sql);
    const bound = params.map((param) => (param instanceof Uint8Array ? param : param));
    return bound.length ? prepared.bind(...(bound as (string | number | null)[])) : prepared;
  };
  return {
    async exec(sql) {
      await database.exec(sql);
    },
    async all<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T[]> {
      const result = await statement(sql, params).all<Record<string, unknown>>();
      return (result.results ?? []) as T[];
    },
    async get<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T | undefined> {
      const row = await statement(sql, params).first<Record<string, unknown>>();
      return (row ?? undefined) as T | undefined;
    },
    async run(sql, params) {
      const result = await statement(sql, params).run();
      return { changes: Number(result.meta.changes ?? 0) };
    },
  };
}

function fileStore(bucket: R2Bucket | undefined): BlobStore {
  if (!bucket) {
    return {
      async put() {
        throw new Error("NO_FILES");
      },
      async get() {
        return null;
      },
      async delete() {
        return undefined;
      },
    };
  }
  return {
    async put(key, bytes, mime) {
      await bucket.put(key, bytes, { httpMetadata: { contentType: mime } });
    },
    async get(key) {
      const object = await bucket.get(key);
      if (!object) return null;
      return { bytes: new Uint8Array(await object.arrayBuffer()), mime: object.httpMetadata?.contentType || "application/octet-stream" };
    },
    async delete(key) {
      await bucket.delete(key);
    },
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const db = d1Adapter(env.DB);
    await migrateAndSeed(db, new Date().toISOString());
    const url = new URL(request.url);
    const app = createApp({
      db,
      files: fileStore(env.FILES),
      now: () => new Date(),
      secureCookies: true,
      getIp: (c: Context) => c.req.header("cf-connecting-ip") ?? "unknown",
      env: {
        adminPassword: env.ADMIN_PASSWORD,
        publicSiteUrl: env.PUBLIC_SITE_URL || url.origin,
        seedContacts: {
          telegram: env.TELEGRAM_CONTACT || "",
          vk: env.VK_CONTACT || "",
          email: env.EMAIL_CONTACT || "",
          phone: env.PHONE_CONTACT || "",
        },
      },
    });
    if (url.pathname.startsWith("/api") || url.pathname === "/sitemap.xml" || url.pathname === "/robots.txt") {
      return app.fetch(request);
    }
    const asset = await env.ASSETS.fetch(request);
    const headers = new Headers(asset.headers);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("X-Frame-Options", "SAMEORIGIN");
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    const type = headers.get("content-type") ?? "";
    if (!type.includes("text/html")) return new Response(asset.body, { status: asset.status, headers });
    const html = applySeo(await asset.text(), url.pathname, env.PUBLIC_SITE_URL || url.origin);
    headers.set("Content-Security-Policy", CSP);
    headers.set("Cache-Control", "no-cache");
    headers.delete("content-length");
    return new Response(html, { status: asset.status, headers });
  },
};
