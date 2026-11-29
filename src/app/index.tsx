import { Redirect } from "expo-router";
import { resolveStage, stageHref } from "@/features/onboarding/stage";
import { useSettings } from "@/features/settings/useSettings";

/** The entry point: sends you to where your stage starts. */
export default function Index() {
  const href = stageHref(resolveStage(useSettings().data));
  return href ? <Redirect href={href} /> : null;
}
