/** @jest-environment node */
import { DEFAULT_SETTINGS } from "@/domain/settings";
import { getSettings, saveSettings } from "../repos/settings";
import { testDb } from "../testing/nodeDb";

describe("settings", () => {
  it("are all defaults on a new database", async () => {
    const db = await testDb();
    expect(await getSettings(db)).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS.checkInTime).toBe("21:00");
    expect(DEFAULT_SETTINGS.questsPerNight).toBe(3);
    expect(DEFAULT_SETTINGS.goodDayAt).toBe(50);
  });

  it("save and read back, leaving the others at their defaults", async () => {
    const db = await testDb();
    await saveSettings(db, { name: "William", checkInTime: "20:30" });
    const settings = await getSettings(db);
    expect(settings.name).toBe("William");
    expect(settings.checkInTime).toBe("20:30");
    expect(settings.comboEnabled).toBe(true);
  });

  it("overwrite an earlier value", async () => {
    const db = await testDb();
    await saveSettings(db, { theme: "dark" });
    await saveSettings(db, { theme: "light" });
    expect((await getSettings(db)).theme).toBe("light");
  });

  it("refuse an invalid value and save nothing", async () => {
    const db = await testDb();
    await expect(saveSettings(db, { checkInTime: "25:00" })).rejects.toThrow();
    expect((await getSettings(db)).checkInTime).toBe("21:00");
  });

  it("fall back to the default for a stored value that no longer fits", async () => {
    const db = await testDb();
    await db.run("INSERT INTO settings (key, value) VALUES ('questsPerNight', '99')");
    await db.run("INSERT INTO settings (key, value) VALUES ('theme', 'not json')");
    const settings = await getSettings(db);
    expect(settings.questsPerNight).toBe(3);
    expect(settings.theme).toBe("system");
  });
});
