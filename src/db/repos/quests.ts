import { toDay } from "@/domain/dates";
import type { Day } from "@/domain/dates";
import type { QuestState } from "@/domain/quests";
import type { Db } from "../types";

/** A quest as the check-in and the board show it. */
export type QuestSummary = QuestState & {
  name: string;
  /** The first unfinished step, or null when it has none left (or no steps). */
  nextStep: string | null;
};

type QuestRow = {
  id: number;
  name: string;
  base_reward: number;
  created_at: string;
  pinned: number;
  last_asked_day: string | null;
  done_at: string | null;
  archived_at: string | null;
  steps_total: number;
  steps_done: number;
  next_step: string | null;
};

const QUEST_SELECT = `
  SELECT q.id, q.name, q.base_reward, q.created_at, q.pinned, q.last_asked_day, q.done_at,
         q.archived_at,
         (SELECT count(*) FROM quest_steps s WHERE s.quest_id = q.id) AS steps_total,
         (SELECT count(*) FROM quest_steps s WHERE s.quest_id = q.id AND s.done_at IS NOT NULL)
           AS steps_done,
         (SELECT s.text FROM quest_steps s WHERE s.quest_id = q.id AND s.done_at IS NULL
          ORDER BY s.sort_order, s.id LIMIT 1) AS next_step
  FROM quests q`;

/** Quests still on the board (not finished or archived), oldest first. More in M6. */
export async function listOpenQuests(db: Db): Promise<QuestSummary[]> {
  const rows = await db.all<QuestRow>(
    `${QUEST_SELECT} WHERE q.done_at IS NULL AND q.archived_at IS NULL ORDER BY q.created_at, q.id`,
  );
  return rows.map(toQuestSummary);
}

export async function getQuest(db: Db, id: number): Promise<QuestSummary | null> {
  const row = await db.get<QuestRow>(`${QUEST_SELECT} WHERE q.id = ?`, [id]);
  return row ? toQuestSummary(row) : null;
}

/** Quests already answered at a check-in on `day`, so they aren't asked twice. */
export async function questsAnsweredOn(db: Db, day: Day): Promise<number[]> {
  const rows = await db.all<{ quest_id: number }>(
    "SELECT DISTINCT quest_id FROM quest_events WHERE day = ? ORDER BY quest_id",
    [day],
  );
  return rows.map((r) => r.quest_id);
}

function toQuestSummary(row: QuestRow): QuestSummary {
  return {
    id: row.id,
    name: row.name,
    baseReward: row.base_reward,
    // Stored as a UTC timestamp; the quest's age counts from the local day it was added.
    createdDay: toDay(new Date(row.created_at)),
    pinned: row.pinned === 1,
    lastAskedDay: row.last_asked_day,
    done: row.done_at !== null,
    archived: row.archived_at !== null,
    stepsTotal: row.steps_total,
    stepsDone: row.steps_done,
    nextStep: row.next_step,
  };
}
