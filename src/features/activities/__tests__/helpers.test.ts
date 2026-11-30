import type { Activity, Category } from "@/db/repos/activities";
import { emptyForm, toForm, toInput } from "../form";
import { formatDay } from "../formatDay";
import { groupActivities } from "../sections";

function activity(id: number, overrides: Partial<Activity> = {}): Activity {
  return {
    id,
    name: `Activity ${id}`,
    icon: "star",
    points: 10,
    categoryId: null,
    sortOrder: id,
    archived: false,
    message: "",
    questions: [],
    ...overrides,
  };
}

const body: Category = { id: 1, name: "Body", sortOrder: 0 };
const mind: Category = { id: 2, name: "Mind", sortOrder: 1 };

describe("groupActivities", () => {
  it("groups by category in category order, with uncategorised last", () => {
    const { sections } = groupActivities(
      [
        activity(1, { categoryId: 2 }),
        activity(2),
        activity(3, { categoryId: 1 }),
        activity(4, { categoryId: 1 }),
      ],
      [body, mind],
    );
    expect(sections.map((s) => [s.category?.name ?? null, s.activities.map((a) => a.id)])).toEqual([
      ["Body", [3, 4]],
      ["Mind", [1]],
      [null, [2]],
    ]);
  });

  it("leaves out empty categories", () => {
    const { sections } = groupActivities([activity(1, { categoryId: 1 })], [body, mind]);
    expect(sections.map((s) => s.category?.name)).toEqual(["Body"]);
  });

  it("puts archived activities in their own list", () => {
    const { sections, archived } = groupActivities(
      [activity(1, { categoryId: 1 }), activity(2, { categoryId: 1, archived: true })],
      [body],
    );
    expect(sections[0].activities.map((a) => a.id)).toEqual([1]);
    expect(archived.map((a) => a.id)).toEqual([2]);
  });

  it("treats a missing category as none", () => {
    const { sections } = groupActivities([activity(1, { categoryId: 99 })], [body]);
    expect(sections).toEqual([
      { key: "none", category: null, activities: [activity(1, { categoryId: 99 })] },
    ]);
  });
});

describe("the editor form", () => {
  it("starts a new activity as Nourishing +10 with a star", () => {
    expect(emptyForm()).toEqual({
      name: "",
      icon: "star",
      polarity: "positive",
      magnitude: 10,
      categoryId: null,
      message: "",
      questions: [],
    });
  });

  it("round-trips an activity", () => {
    const run = activity(5, {
      name: "Went for a run",
      icon: "heart",
      points: -20,
      categoryId: 1,
      message: "Phone in the other room tonight?",
      questions: [{ id: 9, text: "Past midnight?" }],
    });
    const form = toForm(run);
    expect(form).toMatchObject({ polarity: "negative", magnitude: 20 });
    expect(toInput(form)).toEqual({
      name: "Went for a run",
      icon: "heart",
      points: -20,
      categoryId: 1,
      message: "Phone in the other room tonight?",
      questions: [{ id: 9, text: "Past midnight?" }],
    });
  });

  it("drops the id of a question added in the form", () => {
    const form = { ...emptyForm(), name: "Run", questions: [{ text: "Far?" }] };
    expect(toInput(form).questions).toEqual([{ text: "Far?" }]);
  });
});

describe("formatDay", () => {
  it("matches the history design", () => {
    expect(formatDay("2026-11-29")).toBe("Sun 29 Nov");
    expect(formatDay("2027-01-04")).toBe("Mon 4 Jan");
  });
});
