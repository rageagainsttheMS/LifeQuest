import type { Settings } from "@/domain/settings";

/** Which part of the app exists right now. The root layout guards routes by it. */
export type Stage = "loading" | "onboarding" | "app";

export function resolveStage(settings: Settings | undefined): Stage {
  if (!settings) return "loading";
  return settings.onboardingDone ? "app" : "onboarding";
}

/** Where each stage starts. */
export function stageHref(stage: Stage): "/home" | "/welcome" | null {
  if (stage === "app") return "/home";
  if (stage === "onboarding") return "/welcome";
  return null;
}
