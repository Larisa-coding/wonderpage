import type { BlobStore, StoredBlob } from "../shared/db";

export function memoryBlobStore(): BlobStore {
  const files = new Map<string, StoredBlob>();
  return {
    async put(key, bytes, mime) {
      files.set(key, { bytes, mime });
    },
    async get(key) {
      return files.get(key) ?? null;
    },
    async delete(key) {
      files.delete(key);
    },
  };
}
