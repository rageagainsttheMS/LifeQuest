/** @jest-environment node */
import type { ActivityInput } from "@/domain/activities";
import { listActivities } from "../repos/activities";
import { saveStarters } from "../repos/onboarding";
import { getSettings } from "../repos/settings";
import { testDb } from "../testing/nodeDb";

const NOW = "2026-11-29T21:00:00.000Z";

const starter = (name: string, points: number): ActivityInput => ({
  name,
  icon: "star",
  points,
  categoryId: null,
  message: "",
  questions: [],
});

describe("saveStarters", () => {
  it("saves the activities and moves to the next step together", async () => {
    const db = await testDb();
    await saveStarters(db, [starter("Run", 30), starter("Meditate", 15)], "draining", NOW);
    expect((await listActivities(db)).map((a) => a.name)).toEqual(["Run", "Meditate"]);
    expect((await getSettings(db)).onboardingStep).toBe("draining");
  });

  it("saves nothing, and stays on the step, if one activity is invalid", async () => {
    const db = await testDb();
    await expect(
      saveStarters(db, [starter("Run", 30), starter("", 15)], "draining", NOW),
    ).rejects.toThrow();
    expect(await listActivities(db)).toEqual([]);
    expect((await getSettings(db)).onboardingStep).toBe("name");
  });
});
