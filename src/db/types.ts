/** Values SQLite stores. Booleans are 0/1, dates and days are ISO text. */
export type SqlValue = string | number | null;

export type RunResult = { changes: number; lastInsertRowId: number };

/**
 * The only way the app talks to SQLite. Repositories take a `Db`, so the same SQL runs on the phone
 * (`expo-sqlite`) and in Jest (`better-sqlite3`, in `src/db/testing/`).
 */
export interface Db {
  run(sql: string, params?: SqlValue[]): Promise<RunResult>;
  get<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  /** Several statements, no parameters. Only for fixed SQL such as migrations. */
  exec(sql: string): Promise<void>;
  /**
   * Runs `work` in one transaction: everything is written or nothing is. Inside, use the `tx`
   * passed in, not the outer `Db`, or the call waits for the transaction to finish.
   */
  transaction<T>(work: (tx: Db) => Promise<T>): Promise<T>;
}

/** What each SQLite library has to provide; `createDb` builds the rest. */
export interface Driver {
  run(sql: string, params: SqlValue[]): Promise<RunResult>;
  get<T>(sql: string, params: SqlValue[]): Promise<T | null>;
  all<T>(sql: string, params: SqlValue[]): Promise<T[]>;
  exec(sql: string): Promise<void>;
}
