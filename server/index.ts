import { serve } from "@hono/node-server";
import { getConnInfo } from "@hono/node-server/conninfo";
import { resolve } from "node:path";
import { migrateAndSeed } from "../shared/seed";
import { createApp } from "./app";
import { diskBlobStore } from "./disk";
import { loadEnvFile } from "./env";
import { openDatabase } from "./sqlite";
import { attachSite } from "./static";

loadEnvFile(resolve(".env"));
loadEnvFile(resolve(".dev.vars"));

const dataDir = resolve(process.env.DATA_DIR || ".data");
const dbPath = resolve(dataDir, "wonderpage.db");
const db = openDatabase(dbPath);
await migrateAndSeed(db, new Date().toISOString());

const secureFlag = process.env.SECURE_COOKIES;
const secureCookies = secureFlag === "0" || secureFlag === "false" ? false : true;
const adminPassword = process.env.ADMIN_PASSWORD?.trim() || "admin2027";
const app = createApp({
  db,
  files: diskBlobStore(resolve(dataDir, "uploads")),
  now: () => new Date(),
  secureCookies,
  getIp: (c) => getConnInfo(c).remote.address ?? "unknown",
  env: {
    adminPassword,
    publicSiteUrl: process.env.PUBLIC_SITE_URL?.trim() || "",
    seedContacts: {
      telegram: process.env.TELEGRAM_CONTACT || "",
      vk: process.env.VK_CONTACT || "",
      email: process.env.EMAIL_CONTACT || "",
      phone: process.env.PHONE_CONTACT || "",
    },
  },
});

const distReady = attachSite(app, resolve("dist"));
const port = Number(process.env.PORT || 8787);
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  throw new Error("PORT must be an integer from 1 to 65535");
}
const hostname = "0.0.0.0";
serve({ fetch: app.fetch, port, hostname }, (info) => {
  console.log(`WonderPage http://${hostname}:${info.port}`);
  console.log(`Database ${dbPath}`);
  console.log(distReady ? "Site files from dist" : "dist/index.html is missing; API only");
  console.log(process.env.ADMIN_PASSWORD?.trim() ? "Admin password from environment" : "Admin password from built-in default");
});
