import { checkInSchema, unknownAnswers } from "../checkIn.schema";

const base = { day: "2026-11-29", quests: [] };

describe("checkInSchema", () => {
  it("accepts a check-in with activities, answers and quests", () => {
    const parsed = checkInSchema.parse({
      day: "2026-11-29",
      kind: "activities",
      entries: [
        { activityId: 1, answers: [{ questionId: 10, answer: true }] },
        { activityId: 3, answers: [] },
      ],
      quests: [
        { questId: 7, result: "done" },
        { questId: 8, result: "not_today" },
        { questId: 9, result: "step", split: ["Find the number", "Call and book a time"] },
      ],
    });
    expect(parsed.entries).toHaveLength(2);
  });

  it("accepts 'Nothing notable today' with nothing logged", () => {
    expect(checkInSchema.safeParse({ ...base, kind: "nothing_notable", entries: [] }).success).toBe(
      true,
    );
  });

  it("refuses 'Nothing notable' with activities or quests", () => {
    expect(
      checkInSchema.safeParse({
        ...base,
        kind: "nothing_notable",
        entries: [{ activityId: 1, answers: [] }],
      }).success,
    ).toBe(false);
    expect(
      checkInSchema.safeParse({
        day: "2026-11-29",
        kind: "nothing_notable",
        entries: [],
        quests: [{ questId: 7, result: "done" }],
      }).success,
    ).toBe(false);
  });

  it("needs at least one activity for an activities check-in", () => {
    expect(checkInSchema.safeParse({ ...base, kind: "activities", entries: [] }).success).toBe(
      false,
    );
  });

  it("allows each activity once a day", () => {
    const result = checkInSchema.safeParse({
      ...base,
      kind: "activities",
      entries: [
        { activityId: 1, answers: [] },
        { activityId: 1, answers: [] },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("allows one answer per question", () => {
    const result = checkInSchema.safeParse({
      ...base,
      kind: "activities",
      entries: [
        {
          activityId: 1,
          answers: [
            { questionId: 10, answer: true },
            { questionId: 10, answer: false },
          ],
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("allows one result per quest", () => {
    const result = checkInSchema.safeParse({
      ...base,
      kind: "activities",
      entries: [{ activityId: 1, answers: [] }],
      quests: [
        { questId: 7, result: "done" },
        { questId: 7, result: "not_today" },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("needs at least two named steps to split a quest", () => {
    const withSplit = (split: string[]) =>
      checkInSchema.safeParse({
        ...base,
        kind: "activities",
        entries: [{ activityId: 1, answers: [] }],
        quests: [{ questId: 9, result: "step", split }],
      }).success;
    expect(withSplit(["Only one"])).toBe(false);
    expect(withSplit(["Find the number", "  "])).toBe(false);
    expect(withSplit(["Find the number", "Call"])).toBe(true);
  });

  it("only splits on 'Did a piece of it'", () => {
    const result = checkInSchema.safeParse({
      ...base,
      kind: "activities",
      entries: [{ activityId: 1, answers: [] }],
      quests: [{ questId: 9, result: "done", split: ["A", "B"] }],
    });
    expect(result.success).toBe(false);
  });

  it("refuses a malformed day", () => {
    expect(
      checkInSchema.safeParse({ ...base, day: "2026-02-30", kind: "nothing_notable", entries: [] })
        .success,
    ).toBe(false);
  });
});

describe("unknownAnswers", () => {
  const questions = new Map([
    [1, new Set([10, 11])],
    [3, new Set<number>()],
  ]);

  it("is empty when every answer belongs to its activity's questions", () => {
    const entries = [{ activityId: 1, answers: [{ questionId: 11, answer: false }] }];
    expect(unknownAnswers(entries, questions)).toEqual([]);
  });

  it("lists answers to another activity's question or a missing one", () => {
    const entries = [
      { activityId: 3, answers: [{ questionId: 10, answer: true }] },
      { activityId: 2, answers: [{ questionId: 99, answer: true }] },
    ];
    expect(unknownAnswers(entries, questions)).toEqual([
      { activityId: 3, questionId: 10 },
      { activityId: 2, questionId: 99 },
    ]);
  });
});

describe("answers with notes", () => {
  const withAnswer = (answer: object) =>
    checkInSchema.safeParse({
      ...base,
      kind: "activities",
      entries: [{ activityId: 1, answers: [{ questionId: 10, ...answer }] }],
    }).success;

  it("takes yes/no, a note, or both", () => {
    expect(withAnswer({ answer: true })).toBe(true);
    expect(withAnswer({ answer: null, note: "Along the river" })).toBe(true);
    expect(withAnswer({ answer: false, note: "Too windy" })).toBe(true);
  });

  it("refuses an answer with neither, a blank note or one too long", () => {
    expect(withAnswer({ answer: null })).toBe(false);
    expect(withAnswer({ answer: null, note: "   " })).toBe(false);
    expect(withAnswer({ answer: true, note: "x".repeat(301) })).toBe(false);
  });
});
