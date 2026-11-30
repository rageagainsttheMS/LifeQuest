import { isDay, toDay } from "@/domain/dates";
import type { Day } from "@/domain/dates";
import { applyXp } from "@/domain/levels";
import { questInputSchema, questOutcome } from "@/domain/quests";
import type { QuestAnswer, QuestInput, QuestState } from "@/domain/quests";
import { LIMITS } from "@/domain/limits";
import type { Db } from "../types";

export type QuestStep = { id: number; text: string; done: boolean };

/** A quest as the check-in and the board show it. */
export type QuestSummary = QuestState & {
  name: string;
  deadline: Day | null;
  /** The first unfinished step, or null when it has none left (or no steps). */
  nextStep: string | null;
  steps: QuestStep[];
};

export type FinishedQuest = { id: number; name: string; xpEarned: number; doneDay: Day };

type QuestRow = {
  id: number;
  name: string;
  base_reward: number;
  created_at: string;
  deadline: string | null;
  pinned: number;
  last_asked_day: string | null;
  done_at: string | null;
  archived_at: string | null;
  xp_paid: number;
};

const QUEST_SELECT = `
  SELECT q.id, q.name, q.base_reward, q.created_at, q.deadline, q.pinned, q.last_asked_day,
         q.done_at, q.archived_at,
         (SELECT coalesce(sum(e.xp), 0) FROM quest_events e
          WHERE e.quest_id = q.id AND e.kind = 'step') AS xp_paid
  FROM quests q`;

/** Quests still on the board (not finished or archived), oldest first. */
export async function listOpenQuests(db: Db): Promise<QuestSummary[]> {
  const rows = await db.all<QuestRow>(
    `${QUEST_SELECT} WHERE q.done_at IS NULL AND q.archived_at IS NULL ORDER BY q.created_at, q.id`,
  );
  return withSteps(db, rows);
}

export async function getQuest(db: Db, id: number): Promise<QuestSummary | null> {
  const row = await db.get<QuestRow>(`${QUEST_SELECT} WHERE q.id = ?`, [id]);
  return row ? (await withSteps(db, [row]))[0] : null;
}

/** Finished quests, newest first, with everything they paid. */
export async function listFinishedQuests(db: Db, limit = 30): Promise<FinishedQuest[]> {
  const rows = await db.all<{ id: number; name: string; done_at: string; xp: number }>(
    `SELECT q.id, q.name, q.done_at,
            (SELECT coalesce(sum(e.xp), 0) FROM quest_events e WHERE e.quest_id = q.id) AS xp
     FROM quests q WHERE q.done_at IS NOT NULL AND q.archived_at IS NULL
     ORDER BY q.done_at DESC, q.id DESC LIMIT ?`,
    [limit],
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    xpEarned: r.xp,
    doneDay: toDay(new Date(r.done_at)),
  }));
}

/** Quests already answered (or worked on from the board) on `day`, so they aren't asked twice. */
export async function questsAnsweredOn(db: Db, day: Day): Promise<number[]> {
  const rows = await db.all<{ quest_id: number }>(
    "SELECT DISTINCT quest_id FROM quest_events WHERE day = ? ORDER BY quest_id",
    [day],
  );
  return rows.map((r) => r.quest_id);
}

// ---------------------------------------------------------------------------------------------
// Editing

export async function createQuest(db: Db, input: QuestInput, now: Date): Promise<number> {
  const valid = questInputSchema.parse(input);
  const { lastInsertRowId } = await db.run(
    "INSERT INTO quests (name, base_reward, deadline, created_at) VALUES (?, ?, ?, ?)",
    [valid.name, valid.baseReward, valid.deadline, now.toISOString()],
  );
  return lastInsertRowId;
}

export async function updateQuest(db: Db, id: number, input: QuestInput): Promise<void> {
  const valid = questInputSchema.parse(input);
  const result = await db.run(
    "UPDATE quests SET name = ?, base_reward = ?, deadline = ? WHERE id = ?",
    [valid.name, valid.baseReward, valid.deadline, id],
  );
  if (result.changes === 0) throw new Error(`No quest ${id}`);
}

export async function setPinned(db: Db, id: number, pinned: boolean): Promise<void> {
  await db.run("UPDATE quests SET pinned = ? WHERE id = ?", [pinned ? 1 : 0, id]);
}

/** Takes a quest off the board. Its history and the XP it paid stay. */
export async function archiveQuest(db: Db, id: number, now: Date): Promise<void> {
  await db.run("UPDATE quests SET archived_at = ? WHERE id = ?", [now.toISOString(), id]);
}

/**
 * Sets a quest's unfinished steps, in order: existing ones (with `id`) are renamed and reordered,
 * new ones added, unfinished ones left out removed. Finished steps aren't touched.
 */
export async function saveSteps(
  db: Db,
  questId: number,
  steps: { id?: number; text: string }[],
): Promise<void> {
  const clean = steps.map((s) => ({ ...s, text: s.text.trim() }));
  if (clean.some((s) => !s.text || s.text.length > LIMITS.questStepMax)) {
    throw new Error("Each step needs a name");
  }
  await db.transaction(async (tx) => {
    const existing = await tx.all<{ id: number; done_at: string | null }>(
      "SELECT id, done_at FROM quest_steps WHERE quest_id = ?",
      [questId],
    );
    const doneCount = existing.filter((s) => s.done_at !== null).length;
    if (doneCount + clean.length > LIMITS.questStepsMax) throw new Error("Too many steps");
    const open = new Set(existing.filter((s) => s.done_at === null).map((s) => s.id));
    for (const s of clean) {
      if (s.id !== undefined && !open.has(s.id)) {
        throw new Error(`No unfinished step ${s.id} on quest ${questId}`);
      }
    }
    const kept = new Set(clean.flatMap((s) => (s.id === undefined ? [] : [s.id])));
    for (const id of open) {
      if (!kept.has(id)) await tx.run("DELETE FROM quest_steps WHERE id = ?", [id]);
    }
    for (const [i, s] of clean.entries()) {
      const sortOrder = doneCount + i;
      if (s.id === undefined) {
        await tx.run("INSERT INTO quest_steps (quest_id, text, sort_order) VALUES (?, ?, ?)", [
          questId,
          s.text,
          sortOrder,
        ]);
      } else {
        await tx.run("UPDATE quest_steps SET text = ?, sort_order = ? WHERE id = ?", [
          s.text,
          sortOrder,
          s.id,
        ]);
      }
    }
  });
}

// ---------------------------------------------------------------------------------------------
// Progress

export type QuestProgress = {
  questId: number;
  name: string;
  /** XP this paid, after the level floor (never reduced: it's always positive). */
  xp: number;
  done: boolean;
  totalBefore: number;
  totalAfter: number;
};

/** "Did that step" on the board: the next step is done and pays its share. */
export async function completeStep(db: Db, questId: number, now: Date): Promise<QuestProgress> {
  return boardAnswer(db, questId, "step", now);
}

/** "Done" on the board: pays what's left and finishes the quest. */
export async function completeQuest(db: Db, questId: number, now: Date): Promise<QuestProgress> {
  return boardAnswer(db, questId, "done", now);
}

async function boardAnswer(
  db: Db,
  questId: number,
  answer: "done" | "step",
  now: Date,
): Promise<QuestProgress> {
  return db.transaction(async (tx) => {
    const quest = await getQuest(tx, questId);
    if (!quest) throw new Error(`No quest ${questId}`);
    if (answer === "step" && quest.stepsTotal === 0) {
      throw new Error("Split the quest into steps first");
    }
    const totalBefore = await ledgerTotal(tx);
    const result = await recordQuestAnswer(tx, quest, answer, undefined, {
      day: toDay(now),
      stamp: now.toISOString(),
      total: totalBefore,
      asked: false,
    });
    return {
      questId,
      name: quest.name,
      xp: result.xp,
      done: result.done,
      totalBefore,
      totalAfter: result.total,
    };
  });
}

/**
 * Applies one answer to a quest inside a transaction: steps (splitting it if asked), finishing it,
 * the event, and the reward in the XP ledger. Shared by the check-in and the board, so both pay
 * the same way. `asked` marks it as asked at tonight's check-in, which moves the rotation on.
 */
export async function recordQuestAnswer(
  tx: Db,
  quest: QuestSummary,
  answer: QuestAnswer,
  split: string[] | undefined,
  context: { day: Day; stamp: string; total: number; asked: boolean },
): Promise<{ xp: number; done: boolean; total: number }> {
  const { day, stamp, asked } = context;
  const outcome = questOutcome(quest, answer, split?.length);

  if (split) {
    for (const [sortOrder, text] of split.entries()) {
      await tx.run(
        "INSERT INTO quest_steps (quest_id, text, sort_order, done_at) VALUES (?, ?, ?, ?)",
        [quest.id, text.trim(), sortOrder, sortOrder === 0 ? stamp : null],
      );
    }
  } else if (answer === "step") {
    await tx.run(
      `UPDATE quest_steps SET done_at = ? WHERE id = (
         SELECT id FROM quest_steps WHERE quest_id = ? AND done_at IS NULL
         ORDER BY sort_order, id LIMIT 1)`,
      [stamp, quest.id],
    );
  }
  if (outcome.done) {
    await tx.run("UPDATE quest_steps SET done_at = ? WHERE quest_id = ? AND done_at IS NULL", [
      stamp,
      quest.id,
    ]);
    await tx.run("UPDATE quests SET done_at = ? WHERE id = ?", [stamp, quest.id]);
  }
  if (asked) {
    await tx.run("UPDATE quests SET last_asked_day = ? WHERE id = ?", [day, quest.id]);
  }

  const kind = outcome.done ? "done" : answer;
  const { lastInsertRowId: eventId } = await tx.run(
    "INSERT INTO quest_events (quest_id, day, kind, xp, created_at) VALUES (?, ?, ?, ?, ?)",
    [quest.id, day, kind, outcome.xp, stamp],
  );
  let total = context.total;
  let paid = 0;
  if (outcome.xp > 0) {
    const result = applyXp(total, outcome.xp);
    total = result.total;
    paid = result.applied;
    await tx.run(
      `INSERT INTO xp_ledger (day, source, ref, raw, applied, created_at)
       VALUES (?, 'quest', ?, ?, ?, ?)`,
      [day, String(eventId), outcome.xp, result.applied, stamp],
    );
  }
  return { xp: paid, done: outcome.done, total };
}

async function ledgerTotal(db: Db): Promise<number> {
  const row = await db.get<{ total: number }>(
    "SELECT coalesce(sum(applied), 0) AS total FROM xp_ledger",
  );
  return row?.total ?? 0;
}

async function withSteps(db: Db, rows: QuestRow[]): Promise<QuestSummary[]> {
  if (rows.length === 0) return [];
  const steps = await db.all<{
    id: number;
    quest_id: number;
    text: string;
    done_at: string | null;
  }>(
    `SELECT id, quest_id, text, done_at FROM quest_steps
     WHERE quest_id IN (${rows.map(() => "?").join(",")}) ORDER BY sort_order, id`,
    rows.map((r) => r.id),
  );
  return rows.map((row) => {
    const own = steps
      .filter((s) => s.quest_id === row.id)
      .map((s) => ({ id: s.id, text: s.text, done: s.done_at !== null }));
    return {
      id: row.id,
      name: row.name,
      baseReward: row.base_reward,
      // Stored as a UTC timestamp; the quest's age counts from the local day it was added.
      createdDay: toDay(new Date(row.created_at)),
      deadline: row.deadline && isDay(row.deadline) ? row.deadline : null,
      pinned: row.pinned === 1,
      lastAskedDay: row.last_asked_day,
      done: row.done_at !== null,
      archived: row.archived_at !== null,
      stepsTotal: own.length,
      stepsDone: own.filter((s) => s.done).length,
      xpPaid: row.xp_paid,
      nextStep: own.find((s) => !s.done)?.text ?? null,
      steps: own,
    };
  });
}
