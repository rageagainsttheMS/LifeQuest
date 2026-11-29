import type { Migration } from "./index";

/**
 * The MVP schema (BUILD_PLAN "Technical design → Schema"). Days are local dates as `YYYY-MM-DD`;
 * timestamps are ISO strings. Booleans are 0/1. Rows with history are archived, never deleted.
 */
export const core: Migration = {
  version: 1,
  name: "core",
  sql: `
    CREATE TABLE settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE categories (
      id          INTEGER PRIMARY KEY,
      name        TEXT NOT NULL CHECK (length(trim(name)) > 0),
      sort_order  INTEGER NOT NULL DEFAULT 0,
      archived_at TEXT
    );

    CREATE TABLE activities (
      id          INTEGER PRIMARY KEY,
      name        TEXT NOT NULL CHECK (length(trim(name)) > 0),
      icon        TEXT NOT NULL DEFAULT 'star',
      points      INTEGER NOT NULL CHECK (points <> 0),
      category_id INTEGER REFERENCES categories (id),
      repeat      TEXT NOT NULL DEFAULT 'once_a_day' CHECK (repeat IN ('once_a_day')),
      sort_order  INTEGER NOT NULL DEFAULT 0,
      archived_at TEXT,
      created_at  TEXT NOT NULL
    );

    CREATE TABLE activity_messages (
      id          INTEGER PRIMARY KEY,
      activity_id INTEGER NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
      text        TEXT NOT NULL CHECK (length(trim(text)) > 0),
      sort_order  INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE follow_up_questions (
      id          INTEGER PRIMARY KEY,
      activity_id INTEGER NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
      text        TEXT NOT NULL CHECK (length(trim(text)) > 0),
      sort_order  INTEGER NOT NULL DEFAULT 0,
      archived_at TEXT
    );

    CREATE TABLE check_ins (
      day        TEXT PRIMARY KEY
                 CHECK (day GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
      kind       TEXT NOT NULL CHECK (kind IN ('activities', 'nothing_notable')),
      net_points INTEGER NOT NULL,
      xp_raw     INTEGER NOT NULL,
      xp_applied INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Points are a snapshot, so editing an activity later doesn't rewrite history.
    CREATE TABLE check_in_entries (
      id          INTEGER PRIMARY KEY,
      day         TEXT NOT NULL REFERENCES check_ins (day) ON DELETE CASCADE,
      activity_id INTEGER NOT NULL REFERENCES activities (id),
      points      INTEGER NOT NULL CHECK (points <> 0),
      position    INTEGER NOT NULL,
      UNIQUE (day, activity_id)
    );
    CREATE INDEX check_in_entries_activity ON check_in_entries (activity_id, day);

    CREATE TABLE follow_up_answers (
      entry_id    INTEGER NOT NULL REFERENCES check_in_entries (id) ON DELETE CASCADE,
      question_id INTEGER NOT NULL REFERENCES follow_up_questions (id),
      answer      INTEGER NOT NULL CHECK (answer IN (0, 1)),
      PRIMARY KEY (entry_id, question_id)
    );

    CREATE TABLE quests (
      id             INTEGER PRIMARY KEY,
      name           TEXT NOT NULL CHECK (length(trim(name)) > 0),
      base_reward    INTEGER NOT NULL CHECK (base_reward > 0),
      created_at     TEXT NOT NULL,
      deadline       TEXT,
      pinned         INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
      last_asked_day TEXT,
      done_at        TEXT,
      archived_at    TEXT
    );

    CREATE TABLE quest_steps (
      id         INTEGER PRIMARY KEY,
      quest_id   INTEGER NOT NULL REFERENCES quests (id) ON DELETE CASCADE,
      text       TEXT NOT NULL CHECK (length(trim(text)) > 0),
      sort_order INTEGER NOT NULL DEFAULT 0,
      done_at    TEXT
    );

    CREATE TABLE quest_events (
      id         INTEGER PRIMARY KEY,
      quest_id   INTEGER NOT NULL REFERENCES quests (id) ON DELETE CASCADE,
      day        TEXT NOT NULL,
      kind       TEXT NOT NULL CHECK (kind IN ('done', 'step', 'not_today')),
      xp         INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE INDEX quest_events_quest ON quest_events (quest_id, day);

    -- Total XP is sum(applied). raw is before the "never lose a level" floor.
    CREATE TABLE xp_ledger (
      id         INTEGER PRIMARY KEY,
      day        TEXT NOT NULL,
      source     TEXT NOT NULL CHECK (source IN ('check_in', 'quest')),
      ref        TEXT NOT NULL,
      raw        INTEGER NOT NULL,
      applied    INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX xp_ledger_day ON xp_ledger (day);
    -- One ledger row per check-in day; re-editing today replaces it.
    CREATE UNIQUE INDEX xp_ledger_one_per_check_in ON xp_ledger (ref) WHERE source = 'check_in';

    CREATE TABLE holidays (
      id             INTEGER PRIMARY KEY,
      start_day      TEXT NOT NULL,
      end_day        TEXT NOT NULL,
      ended_early_on TEXT,
      CHECK (end_day >= start_day)
    );
  `,
};
