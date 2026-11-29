// Jest only. Never import this from app code: better-sqlite3 is a Node module.
import Database from "better-sqlite3";
import { configure, createDb } from "../createDb";
import { migrate } from "../migrate";
import type { Db } from "../types";

/** A fresh in-memory database with no migrations run. */
export async function emptyTestDb(): Promise<Db> {
  const sqlite = new Database(":memory:");
  const db = createDb({
    run: async (sql, params) => {
      const result = sqlite.prepare(sql).run(...params);
      return { changes: result.changes, lastInsertRowId: Number(result.lastInsertRowid) };
    },
    get: async <T>(sql: string, params: unknown[]) =>
      (sqlite.prepare(sql).get(...params) as T | undefined) ?? null,
    all: async <T>(sql: string, params: unknown[]) => sqlite.prepare(sql).all(...params) as T[],
    exec: async (sql) => {
      sqlite.exec(sql);
    },
  });
  await configure(db);
  return db;
}

/** A fresh in-memory database with every migration applied, as on the phone. */
export async function testDb(): Promise<Db> {
  const db = await emptyTestDb();
  await migrate(db);
  return db;
}
