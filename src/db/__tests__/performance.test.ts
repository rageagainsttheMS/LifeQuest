/** @jest-environment node */
import { exportBackup } from "../backup";
import { seedYear } from "../devSeed";
import { activityHistory, listActivities } from "../repos/activities";
import { checkInDays, getCheckIn, lastLoggedDays, totalXp, xpOnDay } from "../repos/checkIns";
import { listHolidays } from "../repos/holidays";
import { listOpenQuests } from "../repos/quests";
import { testDb } from "../testing/nodeDb";
import { checkInStreak } from "@/domain/streaks";
import { suggestActivities } from "@/domain/suggestions";

const NOW = new Date(2026, 10, 29, 21, 0);
const TODAY = "2026-11-29";

/**
 * BUILD_PLAN 9.3: with a year of data, every read a screen makes stays fast. Node is quicker than a
 * phone, so the limit is generous; the timings are printed to compare with the phone (the
 * developer seed button in Settings loads the same year there).
 */
describe("a year of data", () => {
  it("keeps every screen's reads fast", async () => {
    const db = await testDb();
    await seedYear(db, NOW);
    const days = await checkInDays(db);
    expect(days.length).toBeGreaterThan(300);

    const timings: Record<string, number> = {};
    const time = async (name: string, read: () => Promise<unknown>) => {
      const start = performance.now();
      await read();
      timings[name] = Math.round((performance.now() - start) * 10) / 10;
    };

    await time("Home", async () => {
      const [activities, last, d, holidays] = await Promise.all([
        listActivities(db),
        lastLoggedDays(db),
        checkInDays(db),
        listHolidays(db),
      ]);
      checkInStreak(d, holidays, TODAY);
      suggestActivities(activities, last, TODAY, 3);
      await totalXp(db);
      await xpOnDay(db, TODAY);
      await listOpenQuests(db);
    });
    await time("Activities", () => listActivities(db));
    await time("History", async () => activityHistory(db, (await listActivities(db))[0].id));
    await time("Check-in", () => getCheckIn(db, days.at(-1)!));
    await time("Quests", () => listOpenQuests(db));
    await time("Backup", () => exportBackup(db, NOW));

    console.log("Year of data, read times in ms (Node):", timings);
    for (const ms of Object.values(timings)) expect(ms).toBeLessThan(500);
  }, 60_000);
});
