import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import type { Context } from "hono";
import type { createApp } from "./app";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".map": "application/json",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".wav": "audio/wav",
};

type SiteHit = { file: string; html: boolean };

export function siteFile(root: string, pathname: string): SiteHit | "forbidden" | null {
  const base = resolve(root);
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return "forbidden";
  }
  if (decoded.includes("\0")) return "forbidden";
  const relative = decoded.replace(/^[/\\]+/, "");
  const direct = resolve(base, relative);
  const prefix = base.endsWith(sep) ? base : `${base}${sep}`;
  if (direct !== base && !direct.startsWith(prefix)) return "forbidden";
  if (existsSync(direct) && statSync(direct).isFile()) {
    return { file: direct, html: extname(direct).toLowerCase() === ".html" };
  }
  if (existsSync(direct) && statSync(direct).isDirectory()) {
    const index = join(direct, "index.html");
    if (existsSync(index) && statSync(index).isFile()) return { file: index, html: true };
  }
  const last = decoded.split("/").pop() ?? "";
  if (last.includes(".")) return null;
  const index = join(base, "index.html");
  if (!existsSync(index)) return null;
  return { file: index, html: true };
}

export function attachSite(app: ReturnType<typeof createApp>, distDir: string): boolean {
  const root = resolve(distDir);
  if (!existsSync(join(root, "index.html"))) return false;
  app.use("*", async (c, next) => {
    if (c.req.method !== "GET" && c.req.method !== "HEAD") return next();
    const pathname = new URL(c.req.url).pathname;
    if (pathname === "/api" || pathname.startsWith("/api/")) return next();
    const found = siteFile(root, pathname);
    if (found === "forbidden") return c.text("Forbidden", 403);
    if (!found) return next();
    return sendFile(c, found);
  });
  return true;
}

function sendFile(c: Context, found: SiteHit): Response {
  const bytes = readFileSync(found.file);
  const type = MIME[extname(found.file).toLowerCase()] ?? "application/octet-stream";
  const headers = {
    "Content-Type": type,
    "Content-Length": String(bytes.length),
    "Cache-Control": found.html ? "no-cache" : "public, max-age=3600",
  };
  if (c.req.method === "HEAD") return c.body(null, 200, headers);
  return c.body(bytes, 200, headers);
}
