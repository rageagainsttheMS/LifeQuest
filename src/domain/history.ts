import type { Day } from "./dates";

/** A saved answer to a follow-up question: yes/no, a note, or both. */
export type SavedAnswer = { questionId: number; answer: boolean | null; note?: string };

/** One day an activity was logged, with its follow-up answers. */
export type HistoryEntry = {
  day: Day;
  /** The points it earned that day (a snapshot, so later edits don't change it). */
  points: number;
  answers: SavedAnswer[];
};

/** "14× this month" and "420 XP earned" on the activity history screen. */
export function historyStats(entries: HistoryEntry[], today: Day) {
  const month = today.slice(0, 7);
  return {
    thisMonth: entries.filter((e) => e.day.startsWith(month)).length,
    xpEarned: entries.reduce((sum, e) => sum + e.points, 0),
  };
}

export type YesRate = { questionId: number; text: string; yes: number; answered: number };

/**
 * "Did you run 5 km or more? 9 of 14 yes" over the last `last` times, newest first. Times a
 * question was left unanswered, or got only a note, don't count for or against it.
 */
export function yesRates(
  entries: HistoryEntry[],
  questions: { id: number; text: string }[],
  last: number,
): { window: number; rates: YesRate[] } {
  const recent = entries.slice(0, last);
  const rates = questions.map((q) => {
    const answers = recent.flatMap((e) =>
      e.answers.filter((a) => a.questionId === q.id && a.answer !== null),
    );
    return {
      questionId: q.id,
      text: q.text,
      yes: answers.filter((a) => a.answer).length,
      answered: answers.length,
    };
  });
  return { window: recent.length, rates };
}

/** A `follow_up_answers` row as the app uses it. */
export function toSavedAnswer(row: {
  question_id: number;
  answer: number | null;
  note: string | null;
}): SavedAnswer {
  const answer = row.answer === null ? null : row.answer === 1;
  return row.note === null
    ? { questionId: row.question_id, answer }
    : { questionId: row.question_id, answer, note: row.note };
}
