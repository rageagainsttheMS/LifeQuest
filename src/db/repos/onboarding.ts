import type { ActivityInput } from "@/domain/activities";
import type { OnboardingStep } from "@/domain/settings";
import type { Db } from "../types";
import { writeActivity } from "./activities";
import { writeSettings } from "./settings";

/**
 * Saves first launch's starter activities and moves on to `nextStep` in one transaction, so
 * leaving the app part-way can never save the same activities twice.
 */
export async function saveStarters(
  db: Db,
  inputs: ActivityInput[],
  nextStep: OnboardingStep,
  now: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    for (const input of inputs) await writeActivity(tx, input, now);
    await writeSettings(tx, { onboardingStep: nextStep });
  });
}
