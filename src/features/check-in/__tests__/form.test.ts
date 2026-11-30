import type { Activity } from "@/db/repos/activities";
import {
  checkInFormSchema,
  emptyCheckIn,
  filterActivities,
  fromSaved,
  isTicked,
  setAnswer,
  setNote,
  setQuestResult,
  tally,
  tick,
  toPayload,
  untick,
} from "../form";

const activity = (id: number, points: number, name = `A${id}`): Activity => ({
  id,
  name,
  icon: "star",
  points,
  categoryId: null,
  sortOrder: id,
  archived: false,
  message: "",
  questions: [],
});

const run = activity(1, 30, "Went for a run");
const meditate = activity(2, 15, "Meditated");
const doom = activity(3, -20, "Doomscrolled past midnight");

describe("ticking", () => {
  it("adds and removes activities in the order ticked", () => {
    let form = tick(emptyCheckIn(), 3);
    form = tick(form, 1);
    expect(form.entries.map((e) => e.activityId)).toEqual([3, 1]);
    expect(isTicked(form, 1)).toBe(true);
    form = untick(form, 3);
    expect(form.entries.map((e) => e.activityId)).toEqual([1]);
  });

  it("doesn't tick the same activity twice", () => {
    expect(tick(tick(emptyCheckIn(), 1), 1).entries).toHaveLength(1);
  });

  it("records, changes and clears follow-up answers", () => {
    let form = tick(emptyCheckIn(), 1);
    form = setAnswer(form, 1, 10, true);
    form = setAnswer(form, 1, 11, false);
    form = setAnswer(form, 1, 10, false);
    expect(form.entries[0].answers).toEqual({ 10: false, 11: false });
    form = setAnswer(form, 1, 11, null);
    expect(form.entries[0].answers).toEqual({ 10: false });
  });

  it("drops the answers when an activity is unticked", () => {
    const form = untick(setAnswer(tick(emptyCheckIn(), 1), 1, 10, true), 1);
    expect(tick(form, 1).entries[0].answers).toEqual({});
  });
});

describe("tally", () => {
  it("is the live XP at the top: the doc's example is +25", () => {
    const form = [1, 2, 3].reduce(tick, emptyCheckIn());
    expect(tally(form, [run, meditate, doom])).toBe(25);
  });

  it("ignores an activity it doesn't know", () => {
    expect(tally(tick(emptyCheckIn(), 99), [run])).toBe(0);
  });
});

describe("quest answers", () => {
  it("are set per quest, with a split only for 'Did a piece'", () => {
    let form = setQuestResult(emptyCheckIn(), 7, { result: "done" });
    form = setQuestResult(form, 8, { result: "step", split: ["Find the number", "Call"] });
    expect(form.quests).toEqual({
      7: { result: "done" },
      8: { result: "step", split: ["Find the number", "Call"] },
    });
  });
});

describe("toPayload", () => {
  it("builds the check-in to save, answering unanswered quests 'Not today'", () => {
    let form = tick(tick(emptyCheckIn(), 1), 3);
    form = setAnswer(form, 1, 10, true);
    form = setQuestResult(form, 7, { result: "done" });
    expect(toPayload(form, "2026-11-29", [7, 8])).toEqual({
      day: "2026-11-29",
      kind: "activities",
      entries: [
        { activityId: 1, answers: [{ questionId: 10, answer: true }] },
        { activityId: 3, answers: [] },
      ],
      quests: [
        { questId: 7, result: "done" },
        { questId: 8, result: "not_today" },
      ],
    });
  });

  it("leaves out answers to quests that weren't asked", () => {
    const form = setQuestResult(tick(emptyCheckIn(), 1), 99, { result: "done" });
    expect(toPayload(form, "2026-11-29", []).quests).toEqual([]);
  });

  it("builds 'Nothing notable' with nothing in it", () => {
    expect(toPayload(emptyCheckIn(), "2026-11-29", [7], "nothing_notable")).toEqual({
      day: "2026-11-29",
      kind: "nothing_notable",
      entries: [],
      quests: [],
    });
  });
});

describe("fromSaved", () => {
  it("reopens today's saved check-in", () => {
    const form = fromSaved({
      kind: "activities",
      entries: [{ activityId: 1, answers: [{ questionId: 10, answer: true }] }],
    });
    expect(form.entries).toEqual([{ activityId: 1, answers: { 10: true }, notes: {} }]);
  });

  it("reopens notes, with or without a yes/no", () => {
    const form = fromSaved({
      kind: "activities",
      entries: [
        {
          activityId: 1,
          answers: [
            { questionId: 10, answer: true, note: "Along the river" },
            { questionId: 11, answer: null, note: "Felt slow" },
          ],
        },
      ],
    });
    expect(form.entries[0]).toEqual({
      activityId: 1,
      answers: { 10: true },
      notes: { 10: "Along the river", 11: "Felt slow" },
    });
  });

  it("reopens 'Nothing notable' as an empty list", () => {
    expect(fromSaved({ kind: "nothing_notable", entries: [] }).entries).toEqual([]);
  });
});

describe("the saved draft", () => {
  it("round-trips through the draft schema", () => {
    const form = setQuestResult(setAnswer(tick(emptyCheckIn(), 1), 1, 10, true), 7, {
      result: "not_today",
    });
    expect(checkInFormSchema.parse(JSON.parse(JSON.stringify(form)))).toEqual(form);
  });
});

describe("filterActivities", () => {
  it("matches any part of the name, ignoring case", () => {
    expect(filterActivities([run, meditate, doom], "RUN").map((a) => a.id)).toEqual([1]);
    expect(filterActivities([run, meditate, doom], "  ")).toHaveLength(3);
  });
});

describe("notes", () => {
  it("saves a trimmed note, alone or with a yes/no, and drops empty ones", () => {
    let form = tick(emptyCheckIn(), 1);
    form = setAnswer(form, 1, 10, true);
    form = setNote(form, 1, 10, "  Along the river ");
    form = setNote(form, 1, 11, "Felt slow");
    form = setNote(form, 1, 12, "   ");
    expect(toPayload(form, "2026-11-29", []).entries[0].answers).toEqual([
      { questionId: 10, answer: true, note: "Along the river" },
      { questionId: 11, answer: null, note: "Felt slow" },
    ]);
  });

  it("keeps a yes/no when its note is cleared", () => {
    let form = setAnswer(tick(emptyCheckIn(), 1), 1, 10, false);
    form = setNote(setNote(form, 1, 10, "x"), 1, 10, "");
    expect(toPayload(form, "2026-11-29", []).entries[0].answers).toEqual([
      { questionId: 10, answer: false },
    ]);
  });

  it("loads a draft saved before notes existed", () => {
    const old = { entries: [{ activityId: 1, answers: { 10: true } }], quests: {} };
    expect(checkInFormSchema.safeParse(old).success).toBe(true);
  });

  it("round-trips notes through the draft schema", () => {
    const form = setNote(tick(emptyCheckIn(), 1), 1, 10, "Hills");
    expect(checkInFormSchema.parse(JSON.parse(JSON.stringify(form)))).toEqual(form);
  });
});
