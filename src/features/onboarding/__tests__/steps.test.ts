import { emptyStarters, nextStep, previousStep, startersReady, toStarterInputs } from "../steps";

describe("steps", () => {
  it("go name → time → nourishing → draining → ready", () => {
    expect(nextStep("name")).toBe("time");
    expect(nextStep("time")).toBe("nourishing");
    expect(nextStep("nourishing")).toBe("draining");
    expect(nextStep("draining")).toBe("ready");
    expect(nextStep("ready")).toBe("ready");
  });

  it("only go back before any activity is saved", () => {
    expect(previousStep("time")).toBe("name");
    expect(previousStep("nourishing")).toBe("time");
    expect(previousStep("name")).toBeNull();
    expect(previousStep("draining")).toBeNull();
    expect(previousStep("ready")).toBeNull();
  });
});

describe("starter activities", () => {
  it("start blank at ±10", () => {
    expect(emptyStarters(3)).toEqual([
      { name: "", magnitude: 10, message: "" },
      { name: "", magnitude: 10, message: "" },
      { name: "", magnitude: 10, message: "" },
    ]);
  });

  it("need a name on every one", () => {
    const three = [
      { name: "Run", magnitude: 30, message: "" },
      { name: "Meditate", magnitude: 15, message: "" },
      { name: "Cook at home", magnitude: 20, message: "" },
    ];
    expect(startersReady(three)).toBe(true);
    expect(startersReady([...three.slice(0, 2), { ...three[2], name: "  " }])).toBe(false);
    expect(startersReady([])).toBe(false);
  });

  it("become activities with the right sign and no questions", () => {
    const inputs = toStarterInputs(
      [{ name: " Doomscrolled ", magnitude: 20, message: "Phone away?" }],
      "negative",
    );
    expect(inputs).toEqual([
      {
        name: "Doomscrolled",
        icon: "star",
        points: -20,
        categoryId: null,
        message: "Phone away?",
        questions: [],
      },
    ]);
  });
});
