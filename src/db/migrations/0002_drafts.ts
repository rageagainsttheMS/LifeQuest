import type { Migration } from "./index";

/**
 * Work in progress that should survive the app closing, such as a half-finished check-in. One row
 * per kind of draft; `day` is the day it belongs to, so a stale one can be dropped.
 */
export const drafts: Migration = {
  version: 2,
  name: "drafts",
  sql: `
    CREATE TABLE drafts (
      key        TEXT PRIMARY KEY,
      day        TEXT NOT NULL,
      value      TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `,
};
