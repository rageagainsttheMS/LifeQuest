import type { Db, Driver } from "./types";

/**
 * Wraps a driver in the `Db` interface. Transactions use BEGIN/COMMIT on the same connection, so
 * `PRAGMA foreign_keys` stays on inside them (expo-sqlite's exclusive transactions open a new
 * connection without it). A lock makes everything else wait while a transaction runs, so another
 * query can't slip in between its statements.
 */
export function createDb(driver: Driver): Db {
  let lock: Promise<unknown> = Promise.resolve();

  const waitForLock = async () => {
    // Keep waiting until no transaction is queued behind the one that just finished.
    let current: Promise<unknown>;
    do {
      current = lock;
      await current.catch(() => {});
    } while (current !== lock);
  };

  const direct: Db = {
    run: (sql, params = []) => driver.run(sql, params),
    get: (sql, params = []) => driver.get(sql, params),
    all: (sql, params = []) => driver.all(sql, params),
    exec: (sql) => driver.exec(sql),
    transaction: () => {
      throw new Error("Nested transactions are not supported");
    },
  };

  return {
    run: async (sql, params = []) => {
      await waitForLock();
      return driver.run(sql, params);
    },
    get: async (sql, params = []) => {
      await waitForLock();
      return driver.get(sql, params);
    },
    all: async (sql, params = []) => {
      await waitForLock();
      return driver.all(sql, params);
    },
    exec: async (sql) => {
      await waitForLock();
      return driver.exec(sql);
    },
    transaction: <T>(work: (tx: Db) => Promise<T>): Promise<T> => {
      const result = lock
        .catch(() => {})
        .then(async () => {
          await driver.exec("BEGIN");
          try {
            const value = await work(direct);
            await driver.exec("COMMIT");
            return value;
          } catch (error) {
            await driver.exec("ROLLBACK");
            throw error;
          }
        });
      lock = result;
      return result;
    },
  };
}

/** Run once per connection, before migrations. */
export async function configure(db: Db): Promise<void> {
  await db.exec("PRAGMA journal_mode = WAL;");
  await db.exec("PRAGMA foreign_keys = ON;");
}
