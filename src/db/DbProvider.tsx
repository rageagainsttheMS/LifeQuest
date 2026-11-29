import { SQLiteProvider, useSQLiteContext } from "expo-sqlite";
import type { SQLiteDatabase } from "expo-sqlite";
import type { ReactNode } from "react";
import { configure } from "./createDb";
import { expoDb } from "./expoDb";
import { migrate } from "./migrate";
import type { Db } from "./types";

export const DATABASE_NAME = "lifequest.db";

async function init(sqlite: SQLiteDatabase) {
  const db = expoDb(sqlite);
  await configure(db);
  await migrate(db);
}

/**
 * Opens and migrates the database before drawing anything inside it. A failure is rethrown, so the
 * error boundary above shows it.
 */
export function DbProvider({ children }: { children: ReactNode }) {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={init}>
      {children}
    </SQLiteProvider>
  );
}

export function useDb(): Db {
  return expoDb(useSQLiteContext());
}
