import { DEFAULT_SETTINGS } from "@/domain/settings";
import { resolveStage, stageHref } from "../stage";

describe("resolveStage", () => {
  it("is loading until settings are read", () => {
    expect(resolveStage(undefined)).toBe("loading");
    expect(stageHref("loading")).toBeNull();
  });

  it("starts in onboarding on a new install", () => {
    expect(resolveStage(DEFAULT_SETTINGS)).toBe("onboarding");
    expect(stageHref("onboarding")).toBe("/welcome");
  });

  it("opens the app once onboarding is done", () => {
    expect(resolveStage({ ...DEFAULT_SETTINGS, onboardingDone: true })).toBe("app");
    expect(stageHref("app")).toBe("/home");
  });
});
