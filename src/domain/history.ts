import type { Day } from "./dates";

/** One day an activity was logged, with its follow-up answers. */
export type HistoryEntry = {
  day: Day;
  /** The points it earned that day (a snapshot, so later edits don't change it). */
  points: number;
  answers: { questionId: number; answer: boolean }[];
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
 * question was left unanswered don't count for or against it.
 */
export function yesRates(
  entries: HistoryEntry[],
  questions: { id: number; text: string }[],
  last: number,
): { window: number; rates: YesRate[] } {
  const recent = entries.slice(0, last);
  const rates = questions.map((q) => {
    const answers = recent.flatMap((e) => e.answers.filter((a) => a.questionId === q.id));
    return {
      questionId: q.id,
      text: q.text,
      yes: answers.filter((a) => a.answer).length,
      answered: answers.length,
    };
  });
  return { window: recent.length, rates };
}
