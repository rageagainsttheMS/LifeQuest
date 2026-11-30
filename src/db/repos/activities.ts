import { activityInputSchema } from "@/domain/activities";
import type { ActivityInput } from "@/domain/activities";
import { toSavedAnswer } from "@/domain/history";
import type { HistoryEntry } from "@/domain/history";
import { LIMITS } from "@/domain/limits";
import type { Db } from "../types";

export type Category = { id: number; name: string; sortOrder: number };

export type Question = { id: number; text: string };

export type Activity = {
  id: number;
  name: string;
  icon: string;
  points: number;
  categoryId: number | null;
  sortOrder: number;
  archived: boolean;
  /** Empty when none is set. */
  message: string;
  /** Current questions, in order. Removed ones with answers are archived and not listed. */
  questions: Question[];
};

type ActivityRow = {
  id: number;
  name: string;
  icon: string;
  points: number;
  category_id: number | null;
  sort_order: number;
  archived_at: string | null;
  message: string | null;
};

const ACTIVITY_SELECT = `
  SELECT a.id, a.name, a.icon, a.points, a.category_id, a.sort_order, a.archived_at,
         (SELECT m.text FROM activity_messages m WHERE m.activity_id = a.id
          ORDER BY m.sort_order, m.id LIMIT 1) AS message
  FROM activities a`;

// ---------------------------------------------------------------------------------------------
// Categories

function categoryName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > LIMITS.categoryNameMax) throw new Error("Invalid category name");
  return trimmed;
}

export async function listCategories(db: Db): Promise<Category[]> {
  return db.all<Category>(
    `SELECT id, name, sort_order AS sortOrder FROM categories
     WHERE archived_at IS NULL ORDER BY sort_order, id`,
  );
}

/** Adds a category, or returns the existing one with the same name (any case). */
export async function createCategory(db: Db, name: string): Promise<Category> {
  const clean = categoryName(name);
  return db.transaction(async (tx) => {
    const existing = await tx.get<Category>(
      `SELECT id, name, sort_order AS sortOrder FROM categories
       WHERE archived_at IS NULL AND lower(name) = lower(?)`,
      [clean],
    );
    if (existing) return existing;
    const sortOrder = await nextSortOrder(tx, "categories");
    const { lastInsertRowId } = await tx.run(
      "INSERT INTO categories (name, sort_order) VALUES (?, ?)",
      [clean, sortOrder],
    );
    return { id: lastInsertRowId, name: clean, sortOrder };
  });
}

export async function renameCategory(db: Db, id: number, name: string): Promise<void> {
  await db.run("UPDATE categories SET name = ? WHERE id = ?", [categoryName(name), id]);
}

/** Removes a category. Its activities stay, with no category. */
export async function deleteCategory(db: Db, id: number): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.run("UPDATE activities SET category_id = NULL WHERE category_id = ?", [id]);
    await tx.run("DELETE FROM categories WHERE id = ?", [id]);
  });
}

export async function reorderCategories(db: Db, ids: number[]): Promise<void> {
  await setOrder(db, "categories", ids);
}

// ---------------------------------------------------------------------------------------------
// Activities

/** Every activity, archived ones included (they're flagged), in display order. */
export async function listActivities(db: Db): Promise<Activity[]> {
  const rows = await db.all<ActivityRow>(`${ACTIVITY_SELECT} ORDER BY a.sort_order, a.id`);
  const questions = await db.all<Question & { activity_id: number }>(
    `SELECT id, text, activity_id FROM follow_up_questions
     WHERE archived_at IS NULL ORDER BY sort_order, id`,
  );
  return rows.map((row) =>
    toActivity(
      row,
      questions.filter((q) => q.activity_id === row.id).map(({ id, text }) => ({ id, text })),
    ),
  );
}

export async function getActivity(db: Db, id: number): Promise<Activity | null> {
  const row = await db.get<ActivityRow>(`${ACTIVITY_SELECT} WHERE a.id = ?`, [id]);
  if (!row) return null;
  return toActivity(row, await activeQuestions(db, id));
}

/**
 * Creates an activity, or updates it when `id` is given, with its message and questions, in one
 * transaction. Returns its id.
 */
export async function saveActivity(
  db: Db,
  input: ActivityInput,
  now: string,
  id?: number,
): Promise<number> {
  return db.transaction((tx) => writeActivity(tx, input, now, id));
}

/**
 * `saveActivity`'s work, for a caller that already holds a transaction (first launch saves its
 * starter activities and its progress together).
 */
export async function writeActivity(
  tx: Db,
  input: ActivityInput,
  now: string,
  id?: number,
): Promise<number> {
  const valid = activityInputSchema.parse(input);
  let activityId: number;
  if (id === undefined) {
    const sortOrder = await nextSortOrder(tx, "activities");
    const result = await tx.run(
      `INSERT INTO activities (name, icon, points, category_id, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [valid.name, valid.icon, valid.points, valid.categoryId, sortOrder, now],
    );
    activityId = result.lastInsertRowId;
  } else {
    const result = await tx.run(
      "UPDATE activities SET name = ?, icon = ?, points = ?, category_id = ? WHERE id = ?",
      [valid.name, valid.icon, valid.points, valid.categoryId, id],
    );
    if (result.changes === 0) throw new Error(`No activity ${id}`);
    activityId = id;
  }

  // One message per activity in the MVP; pools come in M17.
  await tx.run("DELETE FROM activity_messages WHERE activity_id = ?", [activityId]);
  if (valid.message) {
    await tx.run("INSERT INTO activity_messages (activity_id, text) VALUES (?, ?)", [
      activityId,
      valid.message,
    ]);
  }

  await saveQuestions(tx, activityId, valid.questions);
  return activityId;
}

async function saveQuestions(
  tx: Db,
  activityId: number,
  questions: ActivityInput["questions"],
): Promise<void> {
  const current = await activeQuestions(tx, activityId);
  const currentIds = new Set(current.map((q) => q.id));
  for (const q of questions) {
    if (q.id !== undefined && !currentIds.has(q.id)) {
      throw new Error(`No question ${q.id} on activity ${activityId}`);
    }
  }

  const kept = new Set(questions.flatMap((q) => (q.id === undefined ? [] : [q.id])));
  for (const old of current) {
    if (kept.has(old.id)) continue;
    const answered = await tx.get("SELECT 1 FROM follow_up_answers WHERE question_id = ? LIMIT 1", [
      old.id,
    ]);
    if (answered) {
      await tx.run("UPDATE follow_up_questions SET archived_at = datetime('now') WHERE id = ?", [
        old.id,
      ]);
    } else {
      await tx.run("DELETE FROM follow_up_questions WHERE id = ?", [old.id]);
    }
  }

  for (const [sortOrder, q] of questions.entries()) {
    if (q.id === undefined) {
      await tx.run(
        "INSERT INTO follow_up_questions (activity_id, text, sort_order) VALUES (?, ?, ?)",
        [activityId, q.text, sortOrder],
      );
    } else {
      await tx.run("UPDATE follow_up_questions SET text = ?, sort_order = ? WHERE id = ?", [
        q.text,
        sortOrder,
        q.id,
      ]);
    }
  }
}

/** Hides an activity from the check-in and the main list. Its history stays. */
export async function archiveActivity(db: Db, id: number, now: string): Promise<void> {
  await db.run("UPDATE activities SET archived_at = ? WHERE id = ?", [now, id]);
}

export async function restoreActivity(db: Db, id: number): Promise<void> {
  await db.run("UPDATE activities SET archived_at = NULL WHERE id = ?", [id]);
}

export async function reorderActivities(db: Db, ids: number[]): Promise<void> {
  await setOrder(db, "activities", ids);
}

// ---------------------------------------------------------------------------------------------
// History

export type ActivityHistory = {
  /** Newest first. */
  entries: HistoryEntry[];
  /** Every question the activity has had, archived ones too, to label old answers. */
  allQuestions: Question[];
};

export async function activityHistory(db: Db, activityId: number): Promise<ActivityHistory> {
  const entries = await db.all<{ id: number; day: string; points: number }>(
    "SELECT id, day, points FROM check_in_entries WHERE activity_id = ? ORDER BY day DESC",
    [activityId],
  );
  const answers = await db.all<{
    entry_id: number;
    question_id: number;
    answer: number | null;
    note: string | null;
  }>(
    `SELECT a.entry_id, a.question_id, a.answer, a.note
     FROM follow_up_answers a
     JOIN check_in_entries e ON e.id = a.entry_id
     JOIN follow_up_questions q ON q.id = a.question_id
     WHERE e.activity_id = ?
     ORDER BY q.sort_order, q.id`,
    [activityId],
  );
  const allQuestions = await db.all<Question>(
    "SELECT id, text FROM follow_up_questions WHERE activity_id = ? ORDER BY sort_order, id",
    [activityId],
  );
  return {
    entries: entries.map((e) => ({
      day: e.day,
      points: e.points,
      answers: answers.filter((a) => a.entry_id === e.id).map(toSavedAnswer),
    })),
    allQuestions,
  };
}

// ---------------------------------------------------------------------------------------------
// Helpers

function toActivity(row: ActivityRow, questions: Question[]): Activity {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    points: row.points,
    categoryId: row.category_id,
    sortOrder: row.sort_order,
    archived: row.archived_at !== null,
    message: row.message ?? "",
    questions,
  };
}

function activeQuestions(db: Db, activityId: number): Promise<Question[]> {
  return db.all<Question>(
    `SELECT id, text FROM follow_up_questions
     WHERE activity_id = ? AND archived_at IS NULL ORDER BY sort_order, id`,
    [activityId],
  );
}

async function nextSortOrder(db: Db, table: "activities" | "categories"): Promise<number> {
  const row = await db.get<{ next: number }>(
    `SELECT coalesce(max(sort_order), -1) + 1 AS next FROM ${table}`,
  );
  return row?.next ?? 0;
}

async function setOrder(db: Db, table: "activities" | "categories", ids: number[]) {
  await db.transaction(async (tx) => {
    for (const [sortOrder, id] of ids.entries()) {
      await tx.run(`UPDATE ${table} SET sort_order = ? WHERE id = ?`, [sortOrder, id]);
    }
  });
}
