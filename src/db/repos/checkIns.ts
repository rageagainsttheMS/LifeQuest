import { checkInSchema, unknownAnswers } from "@/domain/checkIn.schema";
import type { CheckInPayload } from "@/domain/checkIn.schema";
import { toDay } from "@/domain/dates";
import type { Day } from "@/domain/dates";
import { scoreDay } from "@/domain/dayXp";
import { applyXp, reapplyXp } from "@/domain/levels";
import { questOutcome } from "@/domain/quests";
import type { Db } from "../types";
import { getQuest } from "./quests";

export type SavedCheckIn = {
  kind: CheckInPayload["kind"];
  entries: { activityId: number; answers: { questionId: number; answer: boolean }[] }[];
};

export type QuestResultSummary = {
  questId: number;
  name: string;
  /** "Not today" answers are left out of the summary. */
  result: "done" | "step";
  xp: number;
  done: boolean;
};

export type SaveCheckInResult = {
  day: Day;
  kind: CheckInPayload["kind"];
  /** What the check-in's activities changed your XP by, after the floor. */
  xpApplied: number;
  /** Net points before any bonus, for the day's rating. */
  netPoints: number;
  questXp: number;
  /** Total XP before this save (including an earlier save of the same day) and after it. */
  totalBefore: number;
  totalAfter: number;
  quests: QuestResultSummary[];
};

export async function totalXp(db: Db): Promise<number> {
  const row = await db.get<{ total: number }>(
    "SELECT coalesce(sum(applied), 0) AS total FROM xp_ledger",
  );
  return row?.total ?? 0;
}

/** Every day with a check-in, oldest first, for the streak. */
export async function checkInDays(db: Db): Promise<Day[]> {
  const rows = await db.all<{ day: string }>("SELECT day FROM check_ins ORDER BY day");
  return rows.map((r) => r.day);
}

export async function getCheckIn(db: Db, day: Day): Promise<SavedCheckIn | null> {
  const checkIn = await db.get<{ kind: SavedCheckIn["kind"] }>(
    "SELECT kind FROM check_ins WHERE day = ?",
    [day],
  );
  if (!checkIn) return null;
  const entries = await db.all<{ id: number; activity_id: number }>(
    "SELECT id, activity_id FROM check_in_entries WHERE day = ? ORDER BY position",
    [day],
  );
  const answers = await db.all<{ entry_id: number; question_id: number; answer: number }>(
    `SELECT a.entry_id, a.question_id, a.answer FROM follow_up_answers a
     JOIN check_in_entries e ON e.id = a.entry_id
     JOIN follow_up_questions q ON q.id = a.question_id
     WHERE e.day = ? ORDER BY q.sort_order, q.id`,
    [day],
  );
  return {
    kind: checkIn.kind,
    entries: entries.map((e) => ({
      activityId: e.activity_id,
      answers: answers
        .filter((a) => a.entry_id === e.id)
        .map((a) => ({ questionId: a.question_id, answer: a.answer === 1 })),
    })),
  };
}

/**
 * Saves a day's check-in in one transaction: its activities (with the points each was worth that
 * day), follow-up answers, the day's XP (replacing an earlier save of the same day, with the
 * "never lose a level" floor), and quest answers with their rewards. Quests answered once on a
 * day stay answered: a second answer the same day is refused.
 */
export async function saveCheckIn(
  db: Db,
  input: CheckInPayload,
  now: Date,
): Promise<SaveCheckInResult> {
  const payload = checkInSchema.parse(input);
  if (payload.day > toDay(now)) throw new Error("Can't check in for a day in the future");
  const stamp = now.toISOString();

  return db.transaction(async (tx) => {
    const totalBefore = await totalXp(tx);
    const earlier = await tx.get<{ xp_applied: number }>(
      "SELECT xp_applied FROM check_ins WHERE day = ?",
      [payload.day],
    );

    // Activities: each must exist and be active, or already be in today's check-in.
    const loggedToday = new Set(
      (
        await tx.all<{ activity_id: number }>(
          "SELECT activity_id FROM check_in_entries WHERE day = ?",
          [payload.day],
        )
      ).map((r) => r.activity_id),
    );
    const points = new Map<number, number>();
    for (const entry of payload.entries) {
      const row = await tx.get<{ points: number; archived_at: string | null }>(
        "SELECT points, archived_at FROM activities WHERE id = ?",
        [entry.activityId],
      );
      if (!row || (row.archived_at !== null && !loggedToday.has(entry.activityId))) {
        throw new Error(`No active activity ${entry.activityId}`);
      }
      points.set(entry.activityId, row.points);
    }

    const questionsByActivity = new Map<number, Set<number>>();
    for (const entry of payload.entries) {
      const rows = await tx.all<{ id: number }>(
        "SELECT id FROM follow_up_questions WHERE activity_id = ? AND archived_at IS NULL",
        [entry.activityId],
      );
      questionsByActivity.set(entry.activityId, new Set(rows.map((r) => r.id)));
    }
    if (unknownAnswers(payload.entries, questionsByActivity).length > 0) {
      throw new Error("An answer is for a question that isn't on that activity");
    }

    const score = scoreDay(
      payload.entries.map((e) => ({ activityId: e.activityId, points: points.get(e.activityId)! })),
    );
    const xp = earlier
      ? reapplyXp(totalBefore, earlier.xp_applied, score.xpRaw)
      : applyXp(totalBefore, score.xpRaw);

    await tx.run(
      `INSERT INTO check_ins (day, kind, net_points, xp_raw, xp_applied, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (day) DO UPDATE SET kind = excluded.kind, net_points = excluded.net_points,
         xp_raw = excluded.xp_raw, xp_applied = excluded.xp_applied,
         updated_at = excluded.updated_at`,
      [payload.day, payload.kind, score.netPoints, score.xpRaw, xp.applied, stamp, stamp],
    );
    await tx.run("DELETE FROM check_in_entries WHERE day = ?", [payload.day]);
    for (const [position, entry] of payload.entries.entries()) {
      const { lastInsertRowId } = await tx.run(
        "INSERT INTO check_in_entries (day, activity_id, points, position) VALUES (?, ?, ?, ?)",
        [payload.day, entry.activityId, points.get(entry.activityId)!, position],
      );
      for (const a of entry.answers) {
        await tx.run(
          "INSERT INTO follow_up_answers (entry_id, question_id, answer) VALUES (?, ?, ?)",
          [lastInsertRowId, a.questionId, a.answer ? 1 : 0],
        );
      }
    }
    await tx.run("DELETE FROM xp_ledger WHERE source = 'check_in' AND ref = ?", [payload.day]);
    await tx.run(
      `INSERT INTO xp_ledger (day, source, ref, raw, applied, created_at)
       VALUES (?, 'check_in', ?, ?, ?, ?)`,
      [payload.day, payload.day, score.xpRaw, xp.applied, stamp],
    );

    // Quests.
    let total = xp.total;
    let questXp = 0;
    const questResults: QuestResultSummary[] = [];
    for (const answer of payload.quests) {
      const already = await tx.get(
        "SELECT 1 FROM quest_events WHERE quest_id = ? AND day = ? LIMIT 1",
        [answer.questId, payload.day],
      );
      if (already) throw new Error(`Quest ${answer.questId} was already answered today`);
      const quest = await getQuest(tx, answer.questId);
      if (!quest) throw new Error(`Quest ${answer.questId} isn't open`);
      const outcome = questOutcome(quest, answer.result, answer.split?.length);

      if (answer.split) {
        for (const [sortOrder, text] of answer.split.entries()) {
          await tx.run(
            "INSERT INTO quest_steps (quest_id, text, sort_order, done_at) VALUES (?, ?, ?, ?)",
            [quest.id, text, sortOrder, sortOrder === 0 ? stamp : null],
          );
        }
      } else if (answer.result === "step") {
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
      await tx.run("UPDATE quests SET last_asked_day = ? WHERE id = ?", [payload.day, quest.id]);
      const kind = outcome.done ? "done" : answer.result;
      const { lastInsertRowId: eventId } = await tx.run(
        "INSERT INTO quest_events (quest_id, day, kind, xp, created_at) VALUES (?, ?, ?, ?, ?)",
        [quest.id, payload.day, kind, outcome.xp, stamp],
      );
      if (outcome.xp > 0) {
        const paid = applyXp(total, outcome.xp);
        total = paid.total;
        questXp += paid.applied;
        await tx.run(
          `INSERT INTO xp_ledger (day, source, ref, raw, applied, created_at)
           VALUES (?, 'quest', ?, ?, ?, ?)`,
          [payload.day, String(eventId), outcome.xp, paid.applied, stamp],
        );
      }
      if (answer.result !== "not_today") {
        questResults.push({
          questId: quest.id,
          name: quest.name,
          result: answer.result,
          xp: outcome.xp,
          done: outcome.done,
        });
      }
    }

    return {
      day: payload.day,
      kind: payload.kind,
      xpApplied: xp.applied,
      netPoints: score.netPoints,
      questXp,
      totalBefore,
      totalAfter: total,
      quests: questResults,
    };
  });
}
