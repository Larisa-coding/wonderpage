import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Db, SqlParam } from "../shared/db";

export type AppDatabase = Db & { close: () => void };

function bind(params: SqlParam[] = []): Array<string | number | null | Uint8Array> {
  return params.map((param) => param ?? null);
}

export function openDatabase(path: string): AppDatabase {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const sqlite = new DatabaseSync(path, { enableForeignKeyConstraints: true });
  sqlite.exec("PRAGMA foreign_keys = ON");
  return {
    async exec(sql) {
      sqlite.exec(sql);
    },
    async all<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T[]> {
      return sqlite.prepare(sql).all(...bind(params)) as T[];
    },
    async get<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T | undefined> {
      const row = sqlite.prepare(sql).get(...bind(params));
      if (!row) return undefined;
      return row as T;
    },
    async run(sql, params) {
      const result = sqlite.prepare(sql).run(...bind(params));
      return { changes: Number(result.changes) };
    },
    close() {
      sqlite.close();
    },
  };
}
