/** @jest-environment node */
import type { ActivityInput } from "@/domain/activities";
import type { CheckInPayload } from "@/domain/checkIn.schema";
import { activityHistory, archiveActivity, getActivity, saveActivity } from "../repos/activities";
import {
  checkInDays,
  getCheckIn,
  lastLoggedDays,
  saveCheckIn,
  totalXp,
  xpOnDay,
} from "../repos/checkIns";
import { clearDraft, getDraft, saveDraft } from "../repos/drafts";
import { listHolidays } from "../repos/holidays";
import { listOpenQuests, questsAnsweredOn } from "../repos/quests";
import { testDb } from "../testing/nodeDb";
import type { Db } from "../types";

const NOW = new Date(2026, 10, 29, 21, 0);
const TODAY = "2026-11-29";
const ISO = NOW.toISOString();

const activity = (name: string, points: number, questions: string[] = []): ActivityInput => ({
  name,
  icon: "star",
  points,
  categoryId: null,
  message: "",
  questions: questions.map((text) => ({ text })),
});

async function setUp() {
  const db = await testDb();
  const run = await saveActivity(db, activity("Run", 30, ["5 km+?", "Stretched?"]), ISO);
  const meditate = await saveActivity(db, activity("Meditate", 15), ISO);
  const doom = await saveActivity(db, activity("Doomscroll", -20), ISO);
  const [fiveK, stretch] = (await getActivity(db, run))!.questions;
  return { db, run, meditate, doom, fiveK: fiveK.id, stretch: stretch.id };
}

async function addQuest(db: Db, name: string, base: number, created = "2026-11-01T09:00:00") {
  const { lastInsertRowId } = await db.run(
    "INSERT INTO quests (name, base_reward, created_at) VALUES (?, ?, ?)",
    [name, base, new Date(created).toISOString()],
  );
  return lastInsertRowId;
}

const day = (overrides: Partial<CheckInPayload> = {}): CheckInPayload => ({
  day: TODAY,
  kind: "activities",
  entries: [],
  quests: [],
  ...overrides,
});

describe("saveCheckIn", () => {
  it("scores the product doc's example as +25 and records it", async () => {
    const { db, run, meditate, doom, fiveK } = await setUp();
    const result = await saveCheckIn(
      db,
      day({
        entries: [
          { activityId: run, answers: [{ questionId: fiveK, answer: true }] },
          { activityId: meditate, answers: [] },
          { activityId: doom, answers: [] },
        ],
      }),
      NOW,
    );
    expect(result).toMatchObject({ xpApplied: 25, questXp: 0, totalBefore: 0, totalAfter: 25 });
    expect(await totalXp(db)).toBe(25);
    expect(await getCheckIn(db, TODAY)).toEqual({
      kind: "activities",
      entries: [
        { activityId: run, answers: [{ questionId: fiveK, answer: true }] },
        { activityId: meditate, answers: [] },
        { activityId: doom, answers: [] },
      ],
    });
  });

  it("replaces today's earlier save instead of adding to it", async () => {
    const { db, run, doom } = await setUp();
    await saveCheckIn(db, day({ entries: [{ activityId: run, answers: [] }] }), NOW);
    const again = await saveCheckIn(
      db,
      day({
        entries: [
          { activityId: run, answers: [] },
          { activityId: doom, answers: [] },
        ],
      }),
      NOW,
    );
    expect(again).toMatchObject({ totalBefore: 30, xpApplied: 10, totalAfter: 10 });
    expect(await totalXp(db)).toBe(10);
    expect((await getCheckIn(db, TODAY))?.entries).toHaveLength(2);
  });

  it("never takes you below the start of your level", async () => {
    const { db, doom } = await setUp();
    const result = await saveCheckIn(
      db,
      day({ entries: [{ activityId: doom, answers: [] }] }),
      NOW,
    );
    expect(result).toMatchObject({ xpApplied: 0, totalAfter: 0 });
  });

  it("saves 'Nothing notable' with no XP", async () => {
    const { db } = await setUp();
    const result = await saveCheckIn(db, day({ kind: "nothing_notable" }), NOW);
    expect(result.xpApplied).toBe(0);
    expect(await checkInDays(db)).toEqual([TODAY]);
  });

  it("keeps the points an activity was worth that day", async () => {
    const { db, meditate } = await setUp();
    await saveCheckIn(db, day({ entries: [{ activityId: meditate, answers: [] }] }), NOW);
    await saveActivity(db, activity("Meditate", 50), ISO, meditate);
    const row = await db.get<{ points: number }>(
      "SELECT points FROM check_in_entries WHERE activity_id = ?",
      [meditate],
    );
    expect(row?.points).toBe(15);
  });

  it("refuses an archived or unknown activity, but keeps one already logged today", async () => {
    const { db, run, meditate } = await setUp();
    await saveCheckIn(db, day({ entries: [{ activityId: meditate, answers: [] }] }), NOW);
    await archiveActivity(db, meditate, ISO);
    await archiveActivity(db, run, ISO);
    await expect(
      saveCheckIn(db, day({ entries: [{ activityId: run, answers: [] }] }), NOW),
    ).rejects.toThrow(/activity/);
    await expect(
      saveCheckIn(db, day({ entries: [{ activityId: 999, answers: [] }] }), NOW),
    ).rejects.toThrow(/activity/);
    await expect(
      saveCheckIn(db, day({ entries: [{ activityId: meditate, answers: [] }] }), NOW),
    ).resolves.toBeDefined();
  });

  it("refuses an answer to another activity's question", async () => {
    const { db, meditate, fiveK } = await setUp();
    await expect(
      saveCheckIn(
        db,
        day({
          entries: [{ activityId: meditate, answers: [{ questionId: fiveK, answer: true }] }],
        }),
        NOW,
      ),
    ).rejects.toThrow(/question/);
    expect(await getCheckIn(db, TODAY)).toBeNull();
  });

  it("refuses a day in the future", async () => {
    const { db } = await setUp();
    await expect(
      saveCheckIn(db, day({ day: "2026-11-30", kind: "nothing_notable" }), NOW),
    ).rejects.toThrow(/future/);
  });
});

describe("quests at check-in", () => {
  it("Done pays the reward once and finishes the quest", async () => {
    const { db, run } = await setUp();
    const dentist = await addQuest(db, "Book the dentist", 60);
    const result = await saveCheckIn(
      db,
      day({
        entries: [{ activityId: run, answers: [] }],
        quests: [{ questId: dentist, result: "done" }],
      }),
      NOW,
    );
    expect(result).toMatchObject({
      xpApplied: 30,
      questXp: 60,
      totalAfter: 90,
      quests: [{ questId: dentist, name: "Book the dentist", xp: 60, done: true }],
    });
    expect(await listOpenQuests(db)).toEqual([]);
  });

  it("Did a piece splits a quest, with the first step done and its share paid", async () => {
    const { db, run } = await setUp();
    const tax = await addQuest(db, "Sort the tax return", 60);
    const result = await saveCheckIn(
      db,
      day({
        entries: [{ activityId: run, answers: [] }],
        quests: [
          { questId: tax, result: "step", split: ["Find the forms", "Fill them in", "Lodge it"] },
        ],
      }),
      NOW,
    );
    expect(result.questXp).toBe(20);
    const [open] = await listOpenQuests(db);
    expect(open).toMatchObject({ stepsTotal: 3, stepsDone: 1, nextStep: "Fill them in" });
  });

  it("Not today pays nothing and moves the rotation on", async () => {
    const { db, run } = await setUp();
    const grandma = await addQuest(db, "Call Grandma", 40);
    await saveCheckIn(
      db,
      day({
        entries: [{ activityId: run, answers: [] }],
        quests: [{ questId: grandma, result: "not_today" }],
      }),
      NOW,
    );
    const [open] = await listOpenQuests(db);
    expect(open).toMatchObject({ id: grandma, lastAskedDay: TODAY, done: false });
    expect(await questsAnsweredOn(db, TODAY)).toEqual([grandma]);
  });

  it("won't take a second answer to the same quest on the same day", async () => {
    const { db, run } = await setUp();
    const grandma = await addQuest(db, "Call Grandma", 40);
    const payload = day({
      entries: [{ activityId: run, answers: [] }],
      quests: [{ questId: grandma, result: "not_today" }],
    });
    await saveCheckIn(db, payload, NOW);
    await expect(saveCheckIn(db, payload, NOW)).rejects.toThrow(/already/);
  });

  it("keeps quest XP when today's activities are edited later", async () => {
    const { db, run, meditate } = await setUp();
    const dentist = await addQuest(db, "Book the dentist", 60);
    await saveCheckIn(
      db,
      day({
        entries: [{ activityId: run, answers: [] }],
        quests: [{ questId: dentist, result: "done" }],
      }),
      NOW,
    );
    await saveCheckIn(db, day({ entries: [{ activityId: meditate, answers: [] }] }), NOW);
    expect(await totalXp(db)).toBe(15 + 60);
  });

  it("refuses a finished quest", async () => {
    const { db, run } = await setUp();
    const dentist = await addQuest(db, "Book the dentist", 60);
    await db.run("UPDATE quests SET done_at = ? WHERE id = ?", [ISO, dentist]);
    await expect(
      saveCheckIn(
        db,
        day({
          entries: [{ activityId: run, answers: [] }],
          quests: [{ questId: dentist, result: "done" }],
        }),
        NOW,
      ),
    ).rejects.toThrow(/open/);
  });
});

describe("listOpenQuests", () => {
  it("gives each quest's local creation day, steps and next step", async () => {
    const { db } = await setUp();
    const id = await addQuest(db, "Clean the garage", 80, "2026-11-24T10:00:00");
    await db.run(
      "INSERT INTO quest_steps (quest_id, text, sort_order, done_at) VALUES (?, 'Empty it', 0, ?), (?, 'Sweep', 1, NULL)",
      [id, ISO, id],
    );
    expect(await listOpenQuests(db)).toEqual([
      {
        id,
        name: "Clean the garage",
        baseReward: 80,
        createdDay: "2026-11-24",
        pinned: false,
        lastAskedDay: null,
        done: false,
        archived: false,
        stepsTotal: 2,
        stepsDone: 1,
        xpPaid: 0,
        deadline: null,
        nextStep: "Sweep",
        steps: [
          { id: expect.any(Number), text: "Empty it", done: true },
          { id: expect.any(Number), text: "Sweep", done: false },
        ],
      },
    ]);
  });
});

describe("drafts", () => {
  it("save, read back and clear", async () => {
    const db = await testDb();
    expect(await getDraft(db, "check-in")).toBeNull();
    await saveDraft(db, "check-in", TODAY, { entries: [] }, ISO);
    await saveDraft(db, "check-in", TODAY, { entries: [1] }, ISO);
    expect(await getDraft(db, "check-in")).toEqual({ day: TODAY, value: { entries: [1] } });
    await clearDraft(db, "check-in");
    expect(await getDraft(db, "check-in")).toBeNull();
  });
});

describe("listHolidays", () => {
  it("returns holidays oldest first", async () => {
    const db = await testDb();
    await db.run(
      "INSERT INTO holidays (start_day, end_day, ended_early_on) VALUES ('2027-03-01', '2027-03-03', NULL), ('2026-12-21', '2027-01-03', '2026-12-26')",
    );
    expect(await listHolidays(db)).toEqual([
      {
        id: expect.any(Number),
        startDay: "2026-12-21",
        endDay: "2027-01-03",
        endedEarlyOn: "2026-12-26",
      },
      { id: expect.any(Number), startDay: "2027-03-01", endDay: "2027-03-03", endedEarlyOn: null },
    ]);
  });
});

describe("lastLoggedDays and xpOnDay", () => {
  it("give each activity's most recent day, and a day's XP from check-in and quests", async () => {
    const { db, run, meditate } = await setUp();
    await saveCheckIn(
      db,
      day({ day: "2026-11-27", entries: [{ activityId: run, answers: [] }] }),
      NOW,
    );
    await saveCheckIn(
      db,
      day({
        entries: [
          { activityId: run, answers: [] },
          { activityId: meditate, answers: [] },
        ],
        quests: [{ questId: await addQuest(db, "Call Grandma", 40), result: "done" }],
      }),
      NOW,
    );
    const last = await lastLoggedDays(db);
    expect(last.get(run)).toBe(TODAY);
    expect(last.get(meditate)).toBe(TODAY);
    expect(last.size).toBe(2);
    expect(await xpOnDay(db, TODAY)).toBe(45 + 40);
    expect(await xpOnDay(db, "2026-11-27")).toBe(30);
    expect(await xpOnDay(db, "2026-11-01")).toBe(0);
  });
});

describe("follow-up notes", () => {
  it("saves and reads back notes, with and without a yes/no", async () => {
    const { db, run, fiveK, stretch } = await setUp();
    await saveCheckIn(
      db,
      day({
        entries: [
          {
            activityId: run,
            answers: [
              { questionId: fiveK, answer: true, note: "Along the river" },
              { questionId: stretch, answer: null, note: "Only a bit" },
            ],
          },
        ],
      }),
      NOW,
    );
    expect((await getCheckIn(db, TODAY))!.entries[0].answers).toEqual([
      { questionId: fiveK, answer: true, note: "Along the river" },
      { questionId: stretch, answer: null, note: "Only a bit" },
    ]);
    const history = await activityHistory(db, run);
    expect(history.entries[0].answers).toEqual([
      { questionId: fiveK, answer: true, note: "Along the river" },
      { questionId: stretch, answer: null, note: "Only a bit" },
    ]);
  });
});
