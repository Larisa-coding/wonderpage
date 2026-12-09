import { build } from "esbuild";
import { mkdirSync } from "node:fs";

mkdirSync("build", { recursive: true });
await build({
  entryPoints: ["server/index.ts"],
  outfile: "build/server.js",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  legalComments: "none",
  logLevel: "info",
});
