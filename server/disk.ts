import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import type { BlobStore } from "../shared/db";
import { isStorageKey } from "../shared/security";

export function diskBlobStore(root: string): BlobStore {
  mkdirSync(root, { recursive: true });
  const base = resolve(root);
  const pathFor = (key: string) => {
    if (!isStorageKey(key)) throw new Error("bad key");
    const full = resolve(join(base, key));
    const root = base.endsWith(sep) ? base : `${base}${sep}`;
    if (!full.startsWith(root)) throw new Error("bad key");
    return full;
  };
  return {
    async put(key, bytes, mime) {
      const path = pathFor(key);
      writeFileSync(path, bytes);
      writeFileSync(`${path}.mime`, mime);
    },
    async get(key) {
      const path = pathFor(key);
      if (!existsSync(path)) return null;
      const mime = existsSync(`${path}.mime`) ? readFileSync(`${path}.mime`, "utf8") : "application/octet-stream";
      return { bytes: new Uint8Array(readFileSync(path)), mime };
    },
    async delete(key) {
      const path = pathFor(key);
      if (existsSync(path)) unlinkSync(path);
      if (existsSync(`${path}.mime`)) unlinkSync(`${path}.mime`);
    },
  };
}
