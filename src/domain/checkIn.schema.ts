import { z } from "zod";
import { isDay } from "./dates";
import { LIMITS } from "./limits";

const id = z.number().int().positive();

/** Yes/no, a free-text note, or both. */
const answerSchema = z
  .object({
    questionId: id,
    answer: z.boolean().nullable(),
    note: z.string().trim().min(1).max(LIMITS.answerNoteMax).optional(),
  })
  .refine((a) => a.answer !== null || a.note !== undefined, {
    message: "An answer needs yes/no or a note",
  });

const entrySchema = z.object({
  activityId: id,
  /** Answers to the activity's follow-up questions. Any can be left unanswered. */
  answers: z.array(answerSchema).refine((answers) => unique(answers.map((a) => a.questionId)), {
    message: "Each question can be answered once",
  }),
});

const stepText = z.string().trim().min(1).max(LIMITS.questStepMax);

const questResultSchema = z
  .object({
    questId: id,
    result: z.enum(["done", "step", "not_today"]),
    /**
     * "Did a piece of it" on a quest with no steps: the steps to split it into. The first is the
     * piece you just did.
     */
    split: z.array(stepText).min(2).max(LIMITS.questStepsMax).optional(),
  })
  .refine((q) => q.result === "step" || q.split === undefined, {
    message: "Only 'Did a piece of it' can split a quest",
  });

/**
 * One day's check-in, as the check-in screens build it and `saveCheckIn` (M5) takes it. Rules
 * that need the database (the activity exists and isn't archived) are checked there.
 */
export const checkInSchema = z
  .object({
    day: z.string().refine(isDay, { message: "Not a valid day" }),
    kind: z.enum(["activities", "nothing_notable"]),
    entries: z.array(entrySchema).refine((entries) => unique(entries.map((e) => e.activityId)), {
      message: "Each activity can be logged once a day",
    }),
    quests: z.array(questResultSchema).refine((quests) => unique(quests.map((q) => q.questId)), {
      message: "Each quest can be answered once",
    }),
  })
  .refine(
    (c) => c.kind !== "nothing_notable" || (c.entries.length === 0 && c.quests.length === 0),
    {
      message: "'Nothing notable' logs nothing",
    },
  )
  .refine((c) => c.kind !== "activities" || c.entries.length > 0, {
    message: "Pick at least one activity, or choose 'Nothing notable'",
  });

export type CheckInPayload = z.infer<typeof checkInSchema>;
export type CheckInEntry = CheckInPayload["entries"][number];
export type QuestResult = CheckInPayload["quests"][number];

function unique(values: unknown[]): boolean {
  return new Set(values).size === values.length;
}

/**
 * Answers to questions that don't belong to their activity. `questionsByActivity` maps each
 * activity to its current question ids. `saveCheckIn` refuses the check-in if this isn't empty.
 */
export function unknownAnswers(
  entries: Pick<CheckInEntry, "activityId" | "answers">[],
  questionsByActivity: Map<number, Set<number>>,
): { activityId: number; questionId: number }[] {
  return entries.flatMap((entry) =>
    entry.answers
      .filter((a) => !questionsByActivity.get(entry.activityId)?.has(a.questionId))
      .map((a) => ({ activityId: entry.activityId, questionId: a.questionId })),
  );
}
