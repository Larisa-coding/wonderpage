import { serve } from "@hono/node-server";
import { getConnInfo } from "@hono/node-server/conninfo";
import { resolve } from "node:path";
import { migrateAndSeed } from "../shared/seed";
import { createApp } from "./app";
import { diskBlobStore } from "./disk";
import { loadEnvFile } from "./env";
import { openDatabase } from "./sqlite";

loadEnvFile(resolve(".env"));
loadEnvFile(resolve(".dev.vars"));

const dataDir = resolve(process.env.DATA_DIR || ".data");
const dbPath = resolve(dataDir, "wonderpage.db");
const db = openDatabase(dbPath);
await migrateAndSeed(db, new Date().toISOString());

const secureFlag = process.env.SECURE_COOKIES;
const secureCookies = secureFlag === "0" || secureFlag === "false" ? false : true;
const app = createApp({
  db,
  files: diskBlobStore(resolve(dataDir, "uploads")),
  now: () => new Date(),
  secureCookies,
  getIp: (c) => getConnInfo(c).remote.address ?? "unknown",
  env: {
    adminPassword: process.env.ADMIN_PASSWORD,
    publicSiteUrl: process.env.PUBLIC_SITE_URL || "http://127.0.0.1:5173",
    seedContacts: {
      telegram: process.env.TELEGRAM_CONTACT || "",
      vk: process.env.VK_CONTACT || "",
      email: process.env.EMAIL_CONTACT || "",
      phone: process.env.PHONE_CONTACT || "",
    },
  },
});

const port = Number(process.env.PORT || 8787);
serve({ fetch: app.fetch, port, hostname: "127.0.0.1" }, (info) => {
  console.log(`WonderPage API http://127.0.0.1:${info.port}`);
  console.log(`Database ${dbPath}`);
  console.log(`Admin password ${process.env.ADMIN_PASSWORD?.trim() ? "is set" : "is NOT set"}`);
});
