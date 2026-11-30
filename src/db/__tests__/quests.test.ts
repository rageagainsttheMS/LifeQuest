/** @jest-environment node */
import { saveActivity } from "../repos/activities";
import { saveCheckIn, totalXp } from "../repos/checkIns";
import {
  archiveQuest,
  completeQuest,
  completeStep,
  createQuest,
  getQuest,
  listFinishedQuests,
  listOpenQuests,
  questsAnsweredOn,
  saveSteps,
  setPinned,
  updateQuest,
} from "../repos/quests";
import { testDb } from "../testing/nodeDb";

const NOW = new Date(2026, 10, 29, 12, 0);
const LATER = new Date(2026, 11, 2, 18, 0);
const TODAY = "2026-11-29";

describe("creating and editing quests", () => {
  it("adds a quest at the end of the board, dated today", async () => {
    const db = await testDb();
    const id = await createQuest(
      db,
      { name: " Book the dentist ", baseReward: 60, deadline: null },
      NOW,
    );
    expect(await getQuest(db, id)).toMatchObject({
      name: "Book the dentist",
      baseReward: 60,
      createdDay: TODAY,
      deadline: null,
      stepsTotal: 0,
      xpPaid: 0,
    });
  });

  it("validates the name and reward", async () => {
    const db = await testDb();
    await expect(
      createQuest(db, { name: "", baseReward: 60, deadline: null }, NOW),
    ).rejects.toThrow();
    await expect(
      createQuest(db, { name: "Tax", baseReward: 0, deadline: null }, NOW),
    ).rejects.toThrow();
    await expect(
      createQuest(db, { name: "Tax", baseReward: 60, deadline: "31/12/2026" }, NOW),
    ).rejects.toThrow();
  });

  it("updates the name, reward and deadline", async () => {
    const db = await testDb();
    const id = await createQuest(db, { name: "Tax", baseReward: 60, deadline: null }, NOW);
    await updateQuest(db, id, {
      name: "Sort the tax return",
      baseReward: 80,
      deadline: "2026-12-31",
    });
    expect(await getQuest(db, id)).toMatchObject({
      name: "Sort the tax return",
      baseReward: 80,
      deadline: "2026-12-31",
    });
  });

  it("pins and unpins", async () => {
    const db = await testDb();
    const id = await createQuest(db, { name: "Tax", baseReward: 60, deadline: null }, NOW);
    await setPinned(db, id, true);
    expect((await getQuest(db, id))?.pinned).toBe(true);
    await setPinned(db, id, false);
    expect((await getQuest(db, id))?.pinned).toBe(false);
  });

  it("archives a quest off the board", async () => {
    const db = await testDb();
    const id = await createQuest(db, { name: "Tax", baseReward: 60, deadline: null }, NOW);
    await archiveQuest(db, id, NOW);
    expect(await listOpenQuests(db)).toEqual([]);
    expect(await listFinishedQuests(db)).toEqual([]);
  });
});

describe("saveSteps", () => {
  it("sets the steps of a quest", async () => {
    const db = await testDb();
    const id = await createQuest(db, { name: "Garage", baseReward: 80, deadline: null }, NOW);
    await saveSteps(db, id, [{ text: "Empty it" }, { text: " Sweep " }]);
    expect(await getQuest(db, id)).toMatchObject({
      stepsTotal: 2,
      stepsDone: 0,
      nextStep: "Empty it",
    });
  });

  it("edits, reorders, adds and removes unfinished steps, leaving finished ones alone", async () => {
    const db = await testDb();
    const id = await createQuest(db, { name: "Garage", baseReward: 80, deadline: null }, NOW);
    await saveSteps(db, id, [{ text: "Empty it" }, { text: "Sweep" }, { text: "Paint" }]);
    await completeStep(db, id, NOW);
    const [, sweep, paint] = (await getQuest(db, id))!.steps;
    await saveSteps(db, id, [{ id: paint.id, text: "Paint the walls" }, { text: "Put it back" }]);
    const quest = await getQuest(db, id);
    expect(quest?.steps.map((s) => [s.text, s.done])).toEqual([
      ["Empty it", true],
      ["Paint the walls", false],
      ["Put it back", false],
    ]);
    expect(quest?.steps.some((s) => s.id === sweep.id)).toBe(false);
  });

  it("refuses a step from another quest, or a finished one", async () => {
    const db = await testDb();
    const a = await createQuest(db, { name: "A", baseReward: 60, deadline: null }, NOW);
    const b = await createQuest(db, { name: "B", baseReward: 60, deadline: null }, NOW);
    await saveSteps(db, a, [{ text: "One" }, { text: "Two" }]);
    await completeStep(db, a, NOW);
    const [done, open] = (await getQuest(db, a))!.steps;
    await expect(saveSteps(db, b, [{ id: open.id, text: "Stolen" }])).rejects.toThrow(/step/);
    await expect(saveSteps(db, a, [{ id: done.id, text: "Changed" }])).rejects.toThrow(/step/);
  });
});

describe("Did that step and Done, from the board", () => {
  it("pays each step's share and finishes on the last one", async () => {
    const db = await testDb();
    const id = await createQuest(db, { name: "Garage", baseReward: 100, deadline: null }, NOW);
    await saveSteps(db, id, [{ text: "A" }, { text: "B" }, { text: "C" }]);
    expect(await completeStep(db, id, NOW)).toMatchObject({ xp: 33, done: false });
    expect(await completeStep(db, id, NOW)).toMatchObject({ xp: 33, done: false });
    expect(await completeStep(db, id, NOW)).toMatchObject({ xp: 34, done: true, totalAfter: 100 });
    expect(await totalXp(db)).toBe(100);
    expect(await listOpenQuests(db)).toEqual([]);
  });

  it("splits what's left over the new steps when steps change part-way", async () => {
    const db = await testDb();
    const id = await createQuest(db, { name: "Dentist", baseReward: 60, deadline: null }, NOW);
    await saveSteps(db, id, [{ text: "Find the number" }, { text: "Call" }]);
    await completeStep(db, id, NOW); // 30
    const call = (await getQuest(db, id))!.steps[1];
    await saveSteps(db, id, [{ id: call.id, text: "Call" }, { text: "Go" }, { text: "Pay" }]);
    expect((await getQuest(db, id))?.xpPaid).toBe(30);
    expect(await completeStep(db, id, NOW)).toMatchObject({ xp: 10 });
    expect(await completeQuest(db, id, NOW)).toMatchObject({ xp: 20, done: true });
    expect(await totalXp(db)).toBe(60);
  });

  it("Done pays the whole reward for a quest with no steps", async () => {
    const db = await testDb();
    const id = await createQuest(db, { name: "Call Grandma", baseReward: 40, deadline: null }, NOW);
    expect(await completeQuest(db, id, NOW)).toMatchObject({
      name: "Call Grandma",
      xp: 40,
      done: true,
      totalBefore: 0,
      totalAfter: 40,
    });
  });

  it("refuses Did that step on a quest with no steps", async () => {
    const db = await testDb();
    const id = await createQuest(db, { name: "Call Grandma", baseReward: 40, deadline: null }, NOW);
    await expect(completeStep(db, id, NOW)).rejects.toThrow(/steps/);
  });

  it("doesn't count as tonight's answer to the quest, but takes it off tonight's list", async () => {
    const db = await testDb();
    const id = await createQuest(db, { name: "Garage", baseReward: 80, deadline: null }, NOW);
    await saveSteps(db, id, [{ text: "A" }, { text: "B" }]);
    await completeStep(db, id, NOW);
    expect((await getQuest(db, id))?.lastAskedDay).toBeNull();
    expect(await questsAnsweredOn(db, TODAY)).toEqual([id]);
  });

  it("lists finished quests newest first with what they earned", async () => {
    const db = await testDb();
    const a = await createQuest(db, { name: "A", baseReward: 40, deadline: null }, NOW);
    const b = await createQuest(db, { name: "B", baseReward: 60, deadline: null }, NOW);
    await saveSteps(db, b, [{ text: "One" }, { text: "Two" }]);
    await completeStep(db, b, NOW);
    await completeQuest(db, a, NOW);
    await completeQuest(db, b, LATER);
    expect(await listFinishedQuests(db)).toEqual([
      { id: b, name: "B", xpEarned: 60, doneDay: "2026-12-02" },
      { id: a, name: "A", xpEarned: 40, doneDay: TODAY },
    ]);
  });
});

describe("the check-in and the board agree", () => {
  it("a split at check-in, then the rest from the board, pays the base exactly", async () => {
    const db = await testDb();
    const run = await saveActivity(
      db,
      { name: "Run", icon: "star", points: 30, categoryId: null, message: "", questions: [] },
      NOW.toISOString(),
    );
    const id = await createQuest(db, { name: "Tax", baseReward: 100, deadline: null }, NOW);
    await saveCheckIn(
      db,
      {
        day: TODAY,
        kind: "activities",
        entries: [{ activityId: run, answers: [] }],
        quests: [{ questId: id, result: "step", split: ["Forms", "Fill in", "Lodge"] }],
      },
      NOW,
    );
    await completeStep(db, id, LATER);
    await completeStep(db, id, LATER);
    expect(await totalXp(db)).toBe(30 + 100);
  });
});
