import { z } from "zod";
import type { Activity } from "@/db/repos/activities";
import type { CheckInPayload } from "@/domain/checkIn.schema";
import type { Day } from "@/domain/dates";
import { scoreDay } from "@/domain/dayXp";
import type { QuestAnswer } from "@/domain/quests";

/**
 * What the check-in screens hold while you tick things: activities in the order ticked with their
 * yes/no answers, and an answer per quest asked. Also what the draft stores, so it has a schema.
 */
export const checkInFormSchema = z.object({
  entries: z.array(
    z.object({
      activityId: z.number().int().positive(),
      answers: z.record(z.string(), z.boolean()),
    }),
  ),
  quests: z.record(
    z.string(),
    z.object({
      result: z.enum(["done", "step", "not_today"]),
      split: z.array(z.string()).optional(),
    }),
  ),
});

export type CheckInForm = z.infer<typeof checkInFormSchema>;
export type QuestChoice = { result: QuestAnswer; split?: string[] };

export function emptyCheckIn(): CheckInForm {
  return { entries: [], quests: {} };
}

export function isTicked(form: CheckInForm, activityId: number): boolean {
  return form.entries.some((e) => e.activityId === activityId);
}

export function tick(form: CheckInForm, activityId: number): CheckInForm {
  if (isTicked(form, activityId)) return form;
  return { ...form, entries: [...form.entries, { activityId, answers: {} }] };
}

export function untick(form: CheckInForm, activityId: number): CheckInForm {
  return { ...form, entries: form.entries.filter((e) => e.activityId !== activityId) };
}

/** Sets a yes/no answer, or clears it with `null`. */
export function setAnswer(
  form: CheckInForm,
  activityId: number,
  questionId: number,
  answer: boolean | null,
): CheckInForm {
  return {
    ...form,
    entries: form.entries.map((e) => {
      if (e.activityId !== activityId) return e;
      const answers = { ...e.answers };
      if (answer === null) delete answers[questionId];
      else answers[questionId] = answer;
      return { ...e, answers };
    }),
  };
}

export function setQuestResult(
  form: CheckInForm,
  questId: number,
  choice: QuestChoice,
): CheckInForm {
  return { ...form, quests: { ...form.quests, [questId]: choice } };
}

/** The live XP tally at the top of the check-in. */
export function tally(form: CheckInForm, activities: Activity[]): number {
  const points = new Map(activities.map((a) => [a.id, a.points]));
  return scoreDay(
    form.entries.flatMap((e) => {
      const p = points.get(e.activityId);
      return p === undefined ? [] : [{ activityId: e.activityId, points: p }];
    }),
  ).xpRaw;
}

/**
 * The check-in to save. `askedQuestIds` are the quests shown tonight: any left unanswered count as
 * "Not today" (so the rotation moves on), and answers to others are dropped.
 */
export function toPayload(
  form: CheckInForm,
  day: Day,
  askedQuestIds: number[],
  kind: CheckInPayload["kind"] = "activities",
): CheckInPayload {
  if (kind === "nothing_notable") return { day, kind, entries: [], quests: [] };
  return {
    day,
    kind,
    entries: form.entries.map((e) => ({
      activityId: e.activityId,
      answers: Object.entries(e.answers).map(([questionId, answer]) => ({
        questionId: Number(questionId),
        answer,
      })),
    })),
    quests: askedQuestIds.map((questId) => {
      const choice = form.quests[questId] ?? { result: "not_today" as const };
      return choice.split ? { questId, ...choice } : { questId, result: choice.result };
    }),
  };
}

/** Today's saved check-in, reopened for editing. Quest answers stay as saved. */
export function fromSaved(saved: {
  kind: CheckInPayload["kind"];
  entries: { activityId: number; answers: { questionId: number; answer: boolean }[] }[];
}): CheckInForm {
  return {
    entries: saved.entries.map((e) => ({
      activityId: e.activityId,
      answers: Object.fromEntries(e.answers.map((a) => [a.questionId, a.answer])),
    })),
    quests: {},
  };
}

export function filterActivities(activities: Activity[], query: string): Activity[] {
  const q = query.trim().toLowerCase();
  if (!q) return activities;
  return activities.filter((a) => a.name.toLowerCase().includes(q));
}
