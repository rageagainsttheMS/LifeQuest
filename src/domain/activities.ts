import { z } from "zod";
import { LIMITS } from "./limits";

const id = z.number().int().positive();

/**
 * An activity as the editor saves it. Questions with an `id` already exist; the rest are new.
 * Existing questions left out are removed (archived if they have answers, so history keeps them).
 */
export const activityInputSchema = z.object({
  name: z.string().trim().min(1).max(LIMITS.activityNameMax),
  /** A glyph name from the icon picker. */
  icon: z.string().min(1).max(40),
  points: z
    .number()
    .int()
    .min(-LIMITS.pointsMax)
    .max(LIMITS.pointsMax)
    .refine((p) => p !== 0, { message: "Points can't be 0" }),
  categoryId: id.nullable(),
  /** Shown when you log it: a success message when positive, a warning when negative. */
  message: z.string().trim().max(LIMITS.messageMax),
  questions: z
    .array(
      z.object({
        id: id.optional(),
        text: z.string().trim().min(1).max(LIMITS.questionMax),
      }),
    )
    .max(LIMITS.questionsMax)
    .refine(
      (qs) => {
        const ids = qs.flatMap((q) => (q.id === undefined ? [] : [q.id]));
        return new Set(ids).size === ids.length;
      },
      { message: "A question can only appear once" },
    ),
});

export type ActivityInput = z.infer<typeof activityInputSchema>;

/** Nourishing (positive) or Draining (negative), as the editor's toggle calls them. */
export type Polarity = "positive" | "negative";

export function polarityOf(points: number): Polarity {
  return points < 0 ? "negative" : "positive";
}

/** Points from the toggle and the stepper's number. */
export function signedPoints(polarity: Polarity, magnitude: number): number {
  return polarity === "negative" ? -magnitude : magnitude;
}

/** The stepper's − and + buttons: steps of 5, between 5 and the maximum. */
export function stepMagnitude(magnitude: number, direction: 1 | -1): number {
  const step = LIMITS.pointsStep;
  const next =
    direction === 1
      ? Math.floor(magnitude / step) * step + step
      : Math.ceil(magnitude / step) * step - step;
  return Math.min(LIMITS.pointsMax, Math.max(step, next));
}

/** A copy of `items` with the one at `from` moved to `to` (clamped to the list). */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const result = [...items];
  const [item] = result.splice(from, 1);
  result.splice(Math.min(result.length, Math.max(0, to)), 0, item);
  return result;
}
