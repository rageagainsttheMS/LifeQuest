import type { SQLiteDatabase } from "expo-sqlite";
import { createDb } from "./createDb";
import type { Db } from "./types";

const wrapped = new WeakMap<SQLiteDatabase, Db>();

/** The app's `Db`, on expo-sqlite. One wrapper (and so one lock) per connection. */
export function expoDb(sqlite: SQLiteDatabase): Db {
  let db = wrapped.get(sqlite);
  if (!db) {
    db = createDb({
      run: async (sql, params) => {
        const result = await sqlite.runAsync(sql, params);
        return { changes: result.changes, lastInsertRowId: result.lastInsertRowId };
      },
      get: (sql, params) => sqlite.getFirstAsync(sql, params),
      all: (sql, params) => sqlite.getAllAsync(sql, params),
      exec: (sql) => sqlite.execAsync(sql),
    });
    wrapped.set(sqlite, db);
  }
  return db;
}
