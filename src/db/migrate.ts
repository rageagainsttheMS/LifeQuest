import { MIGRATIONS } from "./migrations";
import type { Migration } from "./migrations";
import type { Db } from "./types";

export async function schemaVersion(db: Db): Promise<number> {
  const row = await db.get<{ user_version: number }>("PRAGMA user_version");
  return row?.user_version ?? 0;
}

/**
 * Applies the migrations the database hasn't had yet, each in its own transaction, and records
 * progress in `PRAGMA user_version`. Returns the version reached.
 */
export async function migrate(db: Db, migrations: Migration[] = MIGRATIONS): Promise<number> {
  let version = await schemaVersion(db);
  const latest = migrations.at(-1)?.version ?? 0;
  if (version > latest) {
    // A database from a newer app (for example a restored backup). Don't touch it.
    throw new Error(`Database is version ${version}, newer than this app (${latest})`);
  }
  for (const migration of migrations) {
    if (migration.version <= version) continue;
    await db.transaction(async (tx) => {
      await tx.exec(migration.sql);
      await tx.exec(`PRAGMA user_version = ${migration.version}`);
    });
    version = migration.version;
  }
  return version;
}
