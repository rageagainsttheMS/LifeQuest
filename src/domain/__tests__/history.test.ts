import { historyStats, yesRates } from "../history";
import type { HistoryEntry } from "../history";

const FIVE_K = 10;
const STRETCH = 11;

function entry(day: string, answers: Record<number, boolean>, points = 30): HistoryEntry {
  return {
    day,
    points,
    answers: Object.entries(answers).map(([q, answer]) => ({ questionId: Number(q), answer })),
  };
}

describe("historyStats", () => {
  const entries = [
    entry("2026-11-29", {}),
    entry("2026-11-28", {}),
    entry("2026-11-01", {}, 25),
    entry("2026-10-31", {}, 20),
  ];

  it("counts this month and the XP earned", () => {
    expect(historyStats(entries, "2026-11-29")).toEqual({ thisMonth: 3, xpEarned: 105 });
  });

  it("is zero with no history", () => {
    expect(historyStats([], "2026-11-29")).toEqual({ thisMonth: 0, xpEarned: 0 });
  });
});

describe("yesRates", () => {
  const questions = [
    { id: FIVE_K, text: "Did you run 5 km or more?" },
    { id: STRETCH, text: "Did you stretch afterwards?" },
  ];

  it("counts yes answers over the most recent times", () => {
    // Newest first, as the history lists them.
    const entries = [
      entry("2026-11-29", { [FIVE_K]: true, [STRETCH]: false }),
      entry("2026-11-28", { [FIVE_K]: true, [STRETCH]: true }),
      entry("2026-11-27", { [FIVE_K]: false, [STRETCH]: false }),
    ];
    expect(yesRates(entries, questions, 14)).toEqual({
      window: 3,
      rates: [
        { questionId: FIVE_K, text: "Did you run 5 km or more?", yes: 2, answered: 3 },
        { questionId: STRETCH, text: "Did you stretch afterwards?", yes: 1, answered: 3 },
      ],
    });
  });

  it("only looks at the last N times", () => {
    const entries = [
      entry("2026-11-29", { [FIVE_K]: true }),
      entry("2026-11-28", { [FIVE_K]: true }),
      entry("2026-11-27", { [FIVE_K]: false }),
    ];
    expect(yesRates(entries, questions, 2).rates[0]).toMatchObject({ yes: 2, answered: 2 });
    expect(yesRates(entries, questions, 2).window).toBe(2);
  });

  it("leaves unanswered times out of the count", () => {
    const entries = [entry("2026-11-29", { [FIVE_K]: true }), entry("2026-11-28", {})];
    expect(yesRates(entries, questions, 14).rates[0]).toMatchObject({ yes: 1, answered: 1 });
    expect(yesRates(entries, questions, 14).rates[1]).toMatchObject({ yes: 0, answered: 0 });
  });
});

describe("yesRates with notes", () => {
  it("doesn't count a note-only answer as yes or no", () => {
    const entries: HistoryEntry[] = [
      { day: "2026-11-29", points: 30, answers: [{ questionId: 10, answer: null, note: "Hills" }] },
      { day: "2026-11-28", points: 30, answers: [{ questionId: 10, answer: true, note: "Flat" }] },
    ];
    expect(yesRates(entries, [{ id: 10, text: "5 km+?" }], 14).rates[0]).toMatchObject({
      yes: 1,
      answered: 1,
    });
  });
});
