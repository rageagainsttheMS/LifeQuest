import type { ActivityInput, Polarity } from "@/domain/activities";
import { signedPoints } from "@/domain/activities";
import { ONBOARDING_STEPS } from "@/domain/settings";
import type { OnboardingStep } from "@/domain/settings";
import { DEFAULT_ICON } from "@/features/activities/form";

/** How many of each kind first launch asks for (product doc: three positive, one habit to break). */
export const STARTERS = { nourishing: 3, draining: 1 } as const;

const STARTER_MAGNITUDE = 10;

export function nextStep(step: OnboardingStep): OnboardingStep {
  const index = ONBOARDING_STEPS.indexOf(step);
  return ONBOARDING_STEPS[Math.min(index + 1, ONBOARDING_STEPS.length - 1)];
}

/**
 * Where Back goes. Once the Nourishing activities are saved there's no going back (it would
 * create them twice), so only the name and time steps can be revisited.
 */
export function previousStep(step: OnboardingStep): OnboardingStep | null {
  if (step === "time") return "name";
  if (step === "nourishing") return "time";
  return null;
}

/** One activity in the first-launch form: a lighter version of the full editor. */
export type StarterDraft = { name: string; magnitude: number; message: string };

export function emptyStarters(count: number): StarterDraft[] {
  return Array.from({ length: count }, () => ({
    name: "",
    magnitude: STARTER_MAGNITUDE,
    message: "",
  }));
}

/** Every starter needs a name before you can move on. */
export function startersReady(drafts: StarterDraft[]): boolean {
  return drafts.length > 0 && drafts.every((d) => d.name.trim().length > 0);
}

export function toStarterInputs(drafts: StarterDraft[], polarity: Polarity): ActivityInput[] {
  return drafts.map((d) => ({
    name: d.name.trim(),
    icon: DEFAULT_ICON,
    points: signedPoints(polarity, d.magnitude),
    categoryId: null,
    message: d.message.trim(),
    questions: [],
  }));
}
