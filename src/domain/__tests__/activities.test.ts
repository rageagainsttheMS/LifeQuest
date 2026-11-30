import {
  activityInputSchema,
  moveItem,
  polarityOf,
  signedPoints,
  stepMagnitude,
} from "../activities";

const valid = {
  name: "Went for a run",
  icon: "heart",
  points: 30,
  categoryId: 1,
  message: "Your future self just high-fived you.",
  questions: [
    { text: "Did you run 5 km or more?" },
    { id: 4, text: "Did you stretch afterwards?" },
  ],
};

describe("activityInputSchema", () => {
  it("accepts the design's example", () => {
    expect(activityInputSchema.parse(valid)).toEqual(valid);
  });

  it("trims names, messages and questions", () => {
    const parsed = activityInputSchema.parse({
      ...valid,
      name: "  Went for a run ",
      message: " Nice. ",
      questions: [{ text: " Far? " }],
    });
    expect(parsed.name).toBe("Went for a run");
    expect(parsed.message).toBe("Nice.");
    expect(parsed.questions[0].text).toBe("Far?");
  });

  it("allows no message, no category and no questions", () => {
    expect(
      activityInputSchema.safeParse({ ...valid, message: "", categoryId: null, questions: [] })
        .success,
    ).toBe(true);
  });

  it.each([
    ["an empty name", { name: "   " }],
    ["0 points", { points: 0 }],
    ["fractional points", { points: 2.5 }],
    ["too many points", { points: 501 }],
    ["too few points", { points: -501 }],
    ["a blank question", { questions: [{ text: " " }] }],
    [
      "the same question twice",
      {
        questions: [
          { id: 4, text: "A" },
          { id: 4, text: "B" },
        ],
      },
    ],
    ["eleven questions", { questions: Array.from({ length: 11 }, (_, i) => ({ text: `Q${i}` })) }],
  ])("rejects %s", (_label, change) => {
    expect(activityInputSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });
});

describe("points and the Nourishing / Draining toggle", () => {
  it("reads the polarity from the sign", () => {
    expect(polarityOf(30)).toBe("positive");
    expect(polarityOf(-20)).toBe("negative");
  });

  it("signs the stepper's number by the toggle", () => {
    expect(signedPoints("positive", 30)).toBe(30);
    expect(signedPoints("negative", 20)).toBe(-20);
  });
});

describe("stepMagnitude: the − and + buttons", () => {
  it("moves in steps of 5", () => {
    expect(stepMagnitude(30, 1)).toBe(35);
    expect(stepMagnitude(30, -1)).toBe(25);
  });

  it("snaps an odd number to the next multiple of 5", () => {
    expect(stepMagnitude(32, 1)).toBe(35);
    expect(stepMagnitude(32, -1)).toBe(30);
  });

  it("stays between 5 and 500", () => {
    expect(stepMagnitude(5, -1)).toBe(5);
    expect(stepMagnitude(500, 1)).toBe(500);
    expect(stepMagnitude(3, -1)).toBe(5);
  });
});

describe("moveItem", () => {
  it("moves an item down or up without changing the original", () => {
    const list = ["a", "b", "c", "d"];
    expect(moveItem(list, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveItem(list, 3, 1)).toEqual(["a", "d", "b", "c"]);
    expect(list).toEqual(["a", "b", "c", "d"]);
  });

  it("clamps the target to the list", () => {
    expect(moveItem(["a", "b", "c"], 0, 9)).toEqual(["b", "c", "a"]);
    expect(moveItem(["a", "b", "c"], 2, -4)).toEqual(["c", "a", "b"]);
  });

  it("returns the same order for a move to the same place", () => {
    expect(moveItem(["a", "b"], 1, 1)).toEqual(["a", "b"]);
  });
});
