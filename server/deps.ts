import type { Context } from "hono";
import type { BlobStore, Db } from "../shared/db";

export type AppDeps = {
  db: Db;
  files: BlobStore;
  now: () => Date;
  secureCookies: boolean;
  getIp: (c: Context) => string;
  env: {
    adminPassword?: string;
    publicSiteUrl: string;
    seedContacts: { telegram: string; vk: string; email: string; phone: string };
  };
};
