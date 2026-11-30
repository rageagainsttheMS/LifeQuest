import { suggestActivities } from "../suggestions";
import type { SuggestableActivity } from "../suggestions";

const TODAY = "2026-11-29";

const activity = (id: number, points = 10, archived = false): SuggestableActivity => ({
  id,
  points,
  archived,
});

describe("suggestActivities", () => {
  it("suggests your own Nourishing activities, longest since last done first", () => {
    const lastDone = new Map([
      [1, "2026-11-28"],
      [2, "2026-11-25"],
      [3, "2026-11-27"],
    ]);
    expect(suggestActivities([activity(1), activity(2), activity(3)], lastDone, TODAY, 3)).toEqual([
      { activityId: 2, lastDone: "2026-11-25", daysAgo: 4 },
      { activityId: 3, lastDone: "2026-11-27", daysAgo: 2 },
      { activityId: 1, lastDone: "2026-11-28", daysAgo: 1 },
    ]);
  });

  it("puts never-logged activities after the ones you've done, in list order", () => {
    const lastDone = new Map([[3, "2026-11-20"]]);
    expect(
      suggestActivities([activity(1), activity(2), activity(3)], lastDone, TODAY, 3).map((s) => [
        s.activityId,
        s.daysAgo,
      ]),
    ).toEqual([
      [3, 9],
      [1, null],
      [2, null],
    ]);
  });

  it("leaves out Draining, archived and already-done-today activities", () => {
    const lastDone = new Map([[4, TODAY]]);
    expect(
      suggestActivities(
        [activity(1, -20), activity(2, 10, true), activity(3), activity(4)],
        lastDone,
        TODAY,
        3,
      ).map((s) => s.activityId),
    ).toEqual([3]);
  });

  it("suggests at most `max`", () => {
    const all = [1, 2, 3, 4, 5].map((id) => activity(id));
    expect(suggestActivities(all, new Map(), TODAY, 3)).toHaveLength(3);
  });

  it("breaks ties by list order", () => {
    const lastDone = new Map([
      [2, "2026-11-25"],
      [1, "2026-11-25"],
    ]);
    expect(
      suggestActivities([activity(1), activity(2)], lastDone, TODAY, 3).map((s) => s.activityId),
    ).toEqual([1, 2]);
  });

  it("suggests nothing when there's nothing left to do", () => {
    expect(suggestActivities([], new Map(), TODAY, 3)).toEqual([]);
  });
});
