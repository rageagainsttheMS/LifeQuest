import { contrastRatio } from "../contrast";
import { themes } from "../tokens";

const MIN_TEXT_CONTRAST = 4.5;

describe("contrastRatio", () => {
  it("is 21 for black on white and 1 for identical colours", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1, 5);
  });
});

describe.each(Object.entries(themes))("%s theme", (_name, theme) => {
  const c = theme.colors;

  it("has readable body and muted text on every background", () => {
    for (const bg of [c.background, c.surface, c.field, c.panel]) {
      expect(contrastRatio(c.text, bg)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(contrastRatio(c.textMuted, bg)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    }
  });

  it.each([
    ["onPrimary", "primary"],
    ["onPrimaryTint", "primaryTint"],
    ["onDark", "dark"],
    ["onDanger", "danger"],
    ["onDangerTint", "dangerTint"],
    ["onWarningTint", "warningTint"],
  ] as const)("%s is readable on %s", (fg, bg) => {
    expect(contrastRatio(c[fg], c[bg])).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it("uses a different colour for each day rating", () => {
    expect(new Set(Object.values(theme.ratings)).size).toBe(4);
  });
});
