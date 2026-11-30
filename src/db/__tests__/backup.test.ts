/** @jest-environment node */
import { exportBackup, restoreBackup, summarizeBackup } from "../backup";
import { MIGRATIONS } from "../migrations";
import { getActivity, listActivities, saveActivity } from "../repos/activities";
import { getCheckIn, saveCheckIn, totalXp } from "../repos/checkIns";
import { endHoliday, listHolidays, saveHoliday } from "../repos/holidays";
import { completeStep, createQuest, listOpenQuests, saveSteps } from "../repos/quests";
import { getSettings, saveSettings } from "../repos/settings";
import { testDb } from "../testing/nodeDb";

const NOW = new Date(2026, 10, 29, 21, 0);
const TODAY = "2026-11-29";

async function filledDb() {
  const db = await testDb();
  await saveSettings(db, { name: "William", checkInTime: "20:30", onboardingDone: true });
  const run = await saveActivity(
    db,
    {
      name: "Run",
      icon: "heart",
      points: 30,
      categoryId: null,
      message: "Nice",
      questions: [{ text: "5 km+?" }],
    },
    NOW.toISOString(),
  );
  const fiveK = (await getActivity(db, run))!.questions[0].id;
  await saveCheckIn(
    db,
    {
      day: TODAY,
      kind: "activities",
      entries: [{ activityId: run, answers: [{ questionId: fiveK, answer: true }] }],
      quests: [],
    },
    NOW,
  );
  const quest = await createQuest(db, { name: "Garage", baseReward: 80, deadline: null }, NOW);
  await saveSteps(db, quest, [{ text: "Empty" }, { text: "Sweep" }]);
  await completeStep(db, quest, NOW);
  await saveHoliday(
    db,
    { startDay: "2026-12-21", endDay: "2027-01-03", endedEarlyOn: null },
    TODAY,
  );
  return { db, run, fiveK };
}

describe("backup and restore", () => {
  it("round-trips everything into a fresh install", async () => {
    const { db, run, fiveK } = await filledDb();
    const backup = await exportBackup(db, NOW);
    expect(backup).toMatchObject({ app: "lifequest", schemaVersion: MIGRATIONS.length });

    const fresh = await testDb();
    // Survives being written to a file and read back.
    const summary = await restoreBackup(fresh, JSON.parse(JSON.stringify(backup)));
    expect(summary).toEqual({ checkIns: 1, activities: 1, quests: 1, lastCheckIn: TODAY });

    expect(await getSettings(fresh)).toMatchObject({ name: "William", checkInTime: "20:30" });
    expect(await listActivities(fresh)).toEqual(await listActivities(db));
    expect(await getCheckIn(fresh, TODAY)).toEqual({
      kind: "activities",
      entries: [{ activityId: run, answers: [{ questionId: fiveK, answer: true }] }],
    });
    expect(await totalXp(fresh)).toBe(30 + 40);
    expect(await listOpenQuests(fresh)).toEqual(await listOpenQuests(db));
    expect(await listHolidays(fresh)).toEqual(await listHolidays(db));
  });

  it("replaces what was there", async () => {
    const { db } = await filledDb();
    const backup = await exportBackup(db, NOW);
    const other = await testDb();
    await saveActivity(
      other,
      { name: "Swim", icon: "star", points: 10, categoryId: null, message: "", questions: [] },
      NOW.toISOString(),
    );
    await restoreBackup(other, backup);
    expect((await listActivities(other)).map((a) => a.name)).toEqual(["Run"]);
  });

  it("summarises a backup before restoring", async () => {
    const { db } = await filledDb();
    expect(summarizeBackup(await exportBackup(db, NOW))).toEqual({
      checkIns: 1,
      activities: 1,
      quests: 1,
      lastCheckIn: TODAY,
    });
  });

  it.each([
    ["something that isn't a backup", { hello: "world" }, "not_a_backup"],
    [
      "another app's file",
      { app: "other", schemaVersion: 1, exportedAt: "x", tables: {} },
      "not_a_backup",
    ],
    [
      "a backup from a newer app",
      { app: "lifequest", schemaVersion: 999, exportedAt: "x", tables: {} },
      "newer_app",
    ],
    [
      "an unknown table",
      { app: "lifequest", schemaVersion: 1, exportedAt: "x", tables: { evil: [{ a: 1 }] } },
      "corrupt",
    ],
    [
      "an unknown column",
      {
        app: "lifequest",
        schemaVersion: 1,
        exportedAt: "x",
        tables: { categories: [{ id: 1, "name) VALUES ('x'); DROP TABLE quests; --": "x" }] },
      },
      "corrupt",
    ],
    [
      "rows that break the rules",
      {
        app: "lifequest",
        schemaVersion: 1,
        exportedAt: "x",
        tables: { activities: [{ id: 1, name: "Zero", points: 0, created_at: "x" }] },
      },
      "corrupt",
    ],
  ])("refuses %s and leaves everything as it was", async (_label, raw, code) => {
    const { db } = await filledDb();
    const before = await exportBackup(db, NOW);
    await expect(restoreBackup(db, raw)).rejects.toMatchObject({ code });
    expect(await exportBackup(db, NOW)).toEqual(before);
  });
});

describe("holidays", () => {
  it("are saved after checking the rules", async () => {
    const db = await testDb();
    await saveHoliday(db, { startDay: TODAY, endDay: "2026-12-05", endedEarlyOn: null }, TODAY);
    await expect(
      saveHoliday(db, { startDay: "2026-12-04", endDay: "2026-12-10", endedEarlyOn: null }, TODAY),
    ).rejects.toMatchObject({ code: "overlaps" });
    await expect(
      saveHoliday(db, { startDay: "2026-11-20", endDay: "2026-11-25", endedEarlyOn: null }, TODAY),
    ).rejects.toMatchObject({ code: "starts_in_past" });
  });

  it("can be changed, keeping the start of one already under way", async () => {
    const db = await testDb();
    const id = await saveHoliday(
      db,
      { startDay: "2026-11-27", endDay: "2026-12-01", endedEarlyOn: null },
      "2026-11-27",
    );
    await saveHoliday(
      db,
      { startDay: "2026-11-27", endDay: "2026-12-10", endedEarlyOn: null },
      TODAY,
      id,
    );
    expect(await listHolidays(db)).toEqual([
      { id, startDay: "2026-11-27", endDay: "2026-12-10", endedEarlyOn: null },
    ]);
  });

  it("end early today once started, or are cancelled if not started yet", async () => {
    const db = await testDb();
    const started = await saveHoliday(
      db,
      { startDay: "2026-11-27", endDay: "2026-12-10", endedEarlyOn: null },
      "2026-11-27",
    );
    const later = await saveHoliday(
      db,
      { startDay: "2026-12-21", endDay: "2027-01-03", endedEarlyOn: null },
      TODAY,
    );
    await endHoliday(db, started, TODAY);
    await endHoliday(db, later, TODAY);
    expect(await listHolidays(db)).toEqual([
      { id: started, startDay: "2026-11-27", endDay: "2026-12-10", endedEarlyOn: TODAY },
    ]);
  });
});
