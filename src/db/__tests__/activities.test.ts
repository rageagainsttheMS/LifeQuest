/** @jest-environment node */
import type { ActivityInput } from "@/domain/activities";
import {
  activityHistory,
  archiveActivity,
  createCategory,
  deleteCategory,
  getActivity,
  listActivities,
  listCategories,
  renameCategory,
  reorderActivities,
  reorderCategories,
  restoreActivity,
  saveActivity,
} from "../repos/activities";
import { testDb } from "../testing/nodeDb";
import type { Db } from "../types";

const NOW = "2026-11-29T21:00:00.000Z";

const run: ActivityInput = {
  name: "Went for a run",
  icon: "heart",
  points: 30,
  categoryId: null,
  message: "Your future self just high-fived you.",
  questions: [{ text: "Did you run 5 km or more?" }, { text: "Did you stretch afterwards?" }],
};

/** Logs an activity on a day with answers, as the check-in will (M5). */
async function logDay(
  db: Db,
  day: string,
  activityId: number,
  points: number,
  answers: [number, boolean][] = [],
) {
  await db.run(
    `INSERT OR IGNORE INTO check_ins (day, kind, net_points, xp_raw, xp_applied, created_at, updated_at)
     VALUES (?, 'activities', 0, 0, 0, ?, ?)`,
    [day, NOW, NOW],
  );
  const { lastInsertRowId } = await db.run(
    "INSERT INTO check_in_entries (day, activity_id, points, position) VALUES (?, ?, ?, 0)",
    [day, activityId, points],
  );
  for (const [questionId, answer] of answers) {
    await db.run("INSERT INTO follow_up_answers (entry_id, question_id, answer) VALUES (?, ?, ?)", [
      lastInsertRowId,
      questionId,
      answer ? 1 : 0,
    ]);
  }
}

describe("categories", () => {
  it("are created in order and listed", async () => {
    const db = await testDb();
    await createCategory(db, " Body ");
    await createCategory(db, "Mind");
    expect((await listCategories(db)).map((c) => c.name)).toEqual(["Body", "Mind"]);
  });

  it("reuse an existing category with the same name", async () => {
    const db = await testDb();
    const a = await createCategory(db, "Body");
    const b = await createCategory(db, "body");
    expect(b.id).toBe(a.id);
    expect(await listCategories(db)).toHaveLength(1);
  });

  it("can be renamed and reordered", async () => {
    const db = await testDb();
    const body = await createCategory(db, "Body");
    const mind = await createCategory(db, "Mind");
    await renameCategory(db, body.id, "Health");
    await reorderCategories(db, [mind.id, body.id]);
    expect((await listCategories(db)).map((c) => c.name)).toEqual(["Mind", "Health"]);
  });

  it("refuse a blank name", async () => {
    const db = await testDb();
    await expect(createCategory(db, "  ")).rejects.toThrow();
  });

  it("move their activities to no category when deleted", async () => {
    const db = await testDb();
    const body = await createCategory(db, "Body");
    const id = await saveActivity(db, { ...run, categoryId: body.id }, NOW);
    await deleteCategory(db, body.id);
    expect(await listCategories(db)).toEqual([]);
    expect((await getActivity(db, id))?.categoryId).toBeNull();
  });
});

describe("saveActivity", () => {
  it("creates an activity with its message and questions", async () => {
    const db = await testDb();
    const id = await saveActivity(db, run, NOW);
    const saved = await getActivity(db, id);
    expect(saved).toMatchObject({
      id,
      name: "Went for a run",
      icon: "heart",
      points: 30,
      categoryId: null,
      archived: false,
      message: "Your future self just high-fived you.",
    });
    expect(saved?.questions.map((q) => q.text)).toEqual([
      "Did you run 5 km or more?",
      "Did you stretch afterwards?",
    ]);
  });

  it("validates the input", async () => {
    const db = await testDb();
    await expect(saveActivity(db, { ...run, points: 0 }, NOW)).rejects.toThrow();
    await expect(saveActivity(db, { ...run, name: "" }, NOW)).rejects.toThrow();
  });

  it("refuses a category that doesn't exist", async () => {
    const db = await testDb();
    await expect(saveActivity(db, { ...run, categoryId: 99 }, NOW)).rejects.toThrow();
  });

  it("updates fields, edits and reorders questions, and clears the message", async () => {
    const db = await testDb();
    const id = await saveActivity(db, run, NOW);
    const [fiveK, stretch] = (await getActivity(db, id))!.questions;
    await saveActivity(
      db,
      {
        ...run,
        name: "Run",
        points: 35,
        message: "",
        questions: [
          { id: stretch.id, text: "Stretched?" },
          { id: fiveK.id, text: "5 km+?" },
          { text: "Before 8 am?" },
        ],
      },
      NOW,
      id,
    );
    const saved = await getActivity(db, id);
    expect(saved).toMatchObject({ name: "Run", points: 35, message: "" });
    expect(saved?.questions).toEqual([
      { id: stretch.id, text: "Stretched?" },
      { id: fiveK.id, text: "5 km+?" },
      { id: expect.any(Number), text: "Before 8 am?" },
    ]);
  });

  it("deletes a removed question nobody answered", async () => {
    const db = await testDb();
    const id = await saveActivity(db, run, NOW);
    const [fiveK] = (await getActivity(db, id))!.questions;
    await saveActivity(db, { ...run, questions: [{ id: fiveK.id, text: fiveK.text }] }, NOW, id);
    const rows = await db.all("SELECT id FROM follow_up_questions WHERE activity_id = ?", [id]);
    expect(rows).toHaveLength(1);
  });

  it("archives a removed question that has answers, keeping its history", async () => {
    const db = await testDb();
    const id = await saveActivity(db, run, NOW);
    const [fiveK, stretch] = (await getActivity(db, id))!.questions;
    await logDay(db, "2026-11-28", id, 30, [[stretch.id, true]]);
    await saveActivity(db, { ...run, questions: [{ id: fiveK.id, text: fiveK.text }] }, NOW, id);

    expect((await getActivity(db, id))?.questions.map((q) => q.id)).toEqual([fiveK.id]);
    const history = await activityHistory(db, id);
    expect(history.allQuestions.map((q) => q.id)).toContain(stretch.id);
    expect(history.entries[0].answers).toEqual([{ questionId: stretch.id, answer: true }]);
  });

  it("refuses a question id from another activity", async () => {
    const db = await testDb();
    const first = await saveActivity(db, run, NOW);
    const [question] = (await getActivity(db, first))!.questions;
    const second = await saveActivity(db, { ...run, name: "Swim", questions: [] }, NOW);
    await expect(
      saveActivity(
        db,
        { ...run, name: "Swim", questions: [{ id: question.id, text: "Stolen" }] },
        NOW,
        second,
      ),
    ).rejects.toThrow(/question/);
  });

  it("refuses to update an activity that doesn't exist", async () => {
    const db = await testDb();
    await expect(saveActivity(db, run, NOW, 42)).rejects.toThrow(/activity/);
  });
});

describe("listing, archiving and order", () => {
  it("lists in the order set, new ones at the end", async () => {
    const db = await testDb();
    const a = await saveActivity(db, { ...run, name: "A" }, NOW);
    const b = await saveActivity(db, { ...run, name: "B" }, NOW);
    const c = await saveActivity(db, { ...run, name: "C" }, NOW);
    expect((await listActivities(db)).map((x) => x.name)).toEqual(["A", "B", "C"]);
    await reorderActivities(db, [c, a, b]);
    expect((await listActivities(db)).map((x) => x.name)).toEqual(["C", "A", "B"]);
  });

  it("archives and restores, keeping the activity in the list", async () => {
    const db = await testDb();
    const id = await saveActivity(db, run, NOW);
    await archiveActivity(db, id, NOW);
    expect((await getActivity(db, id))?.archived).toBe(true);
    expect(await listActivities(db)).toHaveLength(1);
    await restoreActivity(db, id);
    expect((await getActivity(db, id))?.archived).toBe(false);
  });

  it("returns null for an activity that doesn't exist", async () => {
    const db = await testDb();
    expect(await getActivity(db, 7)).toBeNull();
  });
});

describe("activityHistory", () => {
  it("lists each logged day newest first, with points and answers", async () => {
    const db = await testDb();
    const id = await saveActivity(db, run, NOW);
    const [fiveK, stretch] = (await getActivity(db, id))!.questions;
    await logDay(db, "2026-11-27", id, 30, [[fiveK.id, false]]);
    await logDay(db, "2026-11-29", id, 30, [
      [fiveK.id, true],
      [stretch.id, false],
    ]);
    await logDay(db, "2026-11-28", id, 25);

    const history = await activityHistory(db, id);
    expect(history.entries).toEqual([
      {
        day: "2026-11-29",
        points: 30,
        answers: [
          { questionId: fiveK.id, answer: true },
          { questionId: stretch.id, answer: false },
        ],
      },
      { day: "2026-11-28", points: 25, answers: [] },
      { day: "2026-11-27", points: 30, answers: [{ questionId: fiveK.id, answer: false }] },
    ]);
  });

  it("only includes this activity", async () => {
    const db = await testDb();
    const runId = await saveActivity(db, run, NOW);
    const swim = await saveActivity(db, { ...run, name: "Swim", questions: [] }, NOW);
    await logDay(db, "2026-11-29", swim, 20);
    expect((await activityHistory(db, runId)).entries).toEqual([]);
  });
});
