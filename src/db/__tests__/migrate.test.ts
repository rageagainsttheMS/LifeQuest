/** @jest-environment node */
import { migrate, schemaVersion } from "../migrate";
import { MIGRATIONS } from "../migrations";
import { emptyTestDb, testDb } from "../testing/nodeDb";

const NOW = "2026-11-29T21:00:00.000Z";

describe("migrations", () => {
  it("count up from 1 with no gaps", () => {
    MIGRATIONS.forEach((m, i) => expect(m.version).toBe(i + 1));
  });

  it("bring an empty database to the latest version", async () => {
    const db = await emptyTestDb();
    expect(await schemaVersion(db)).toBe(0);
    expect(await migrate(db)).toBe(MIGRATIONS.length);
    expect(await schemaVersion(db)).toBe(MIGRATIONS.length);
  });

  it("do nothing the second time", async () => {
    const db = await testDb();
    expect(await migrate(db)).toBe(MIGRATIONS.length);
  });

  it("refuse a database from a newer app", async () => {
    const db = await testDb();
    await db.exec(`PRAGMA user_version = ${MIGRATIONS.length + 1}`);
    await expect(migrate(db)).rejects.toThrow(/newer than this app/);
  });

  it("roll back a migration that fails, leaving the version alone", async () => {
    const db = await testDb();
    const broken = [
      ...MIGRATIONS,
      {
        version: MIGRATIONS.length + 1,
        name: "broken",
        sql: "CREATE TABLE half (id INTEGER); NOT SQL;",
      },
    ];
    await expect(migrate(db, broken)).rejects.toThrow();
    expect(await schemaVersion(db)).toBe(MIGRATIONS.length);
    const half = await db.get("SELECT name FROM sqlite_master WHERE name = 'half'");
    expect(half).toBeNull();
  });
});

describe("core schema", () => {
  it("enforces foreign keys", async () => {
    const db = await testDb();
    await expect(
      db.run("INSERT INTO activity_messages (activity_id, text) VALUES (?, ?)", [999, "Hi"]),
    ).rejects.toThrow(/FOREIGN KEY/);
  });

  it("rejects an activity worth 0 points", async () => {
    const db = await testDb();
    await expect(
      db.run("INSERT INTO activities (name, points, created_at) VALUES (?, ?, ?)", [
        "Nothing",
        0,
        NOW,
      ]),
    ).rejects.toThrow(/CHECK/);
  });

  it("allows one check-in per day", async () => {
    const db = await testDb();
    const insert = () =>
      db.run(
        `INSERT INTO check_ins (day, kind, net_points, xp_raw, xp_applied, created_at, updated_at)
         VALUES (?, 'nothing_notable', 0, 0, 0, ?, ?)`,
        ["2026-11-29", NOW, NOW],
      );
    await insert();
    await expect(insert()).rejects.toThrow(/UNIQUE/);
  });

  it("rejects a day that isn't YYYY-MM-DD", async () => {
    const db = await testDb();
    await expect(
      db.run(
        `INSERT INTO check_ins (day, kind, net_points, xp_raw, xp_applied, created_at, updated_at)
         VALUES (?, 'nothing_notable', 0, 0, 0, ?, ?)`,
        ["29/11/2026", NOW, NOW],
      ),
    ).rejects.toThrow(/CHECK/);
  });

  it("keeps one XP ledger row per check-in day", async () => {
    const db = await testDb();
    const insert = () =>
      db.run(
        `INSERT INTO xp_ledger (day, source, ref, raw, applied, created_at)
         VALUES ('2026-11-29', 'check_in', '2026-11-29', 25, 25, ?)`,
        [NOW],
      );
    await insert();
    await expect(insert()).rejects.toThrow(/UNIQUE/);
  });

  it("rejects a holiday that ends before it starts", async () => {
    const db = await testDb();
    await expect(
      db.run("INSERT INTO holidays (start_day, end_day) VALUES (?, ?)", [
        "2026-12-21",
        "2026-12-20",
      ]),
    ).rejects.toThrow(/CHECK/);
  });
});

describe("transactions", () => {
  it("write nothing when the work fails", async () => {
    const db = await testDb();
    await expect(
      db.transaction(async (tx) => {
        await tx.run("INSERT INTO categories (name) VALUES (?)", ["Body"]);
        throw new Error("stop");
      }),
    ).rejects.toThrow("stop");
    expect(await db.all("SELECT * FROM categories")).toEqual([]);
  });

  it("make other queries wait until they finish", async () => {
    const db = await testDb();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const tx = db.transaction(async (t) => {
      await t.run("INSERT INTO categories (name) VALUES (?)", ["Body"]);
      await gate;
      await t.run("INSERT INTO categories (name) VALUES (?)", ["Mind"]);
    });
    const read = db.all<{ name: string }>("SELECT name FROM categories ORDER BY id");
    release();
    await tx;
    expect((await read).map((r) => r.name)).toEqual(["Body", "Mind"]);
  });
});
