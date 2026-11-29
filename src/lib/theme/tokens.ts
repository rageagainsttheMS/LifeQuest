export type ColorScheme = "light" | "dark";

/** A background with the text colour that reads on it. */
export type Shade = { bg: string; fg: string };

export type DayRating = "rough" | "steady" | "good" | "epic";

export type Theme = {
  scheme: ColorScheme;
  colors: {
    /** Screen background (cream). */
    background: string;
    /** Cards and sheets. */
    surface: string;
    /** Input fields. */
    field: string;
    /** Darker cream panel, e.g. the reminder card in Settings. */
    panel: string;
    text: string;
    textMuted: string;
    border: string;
    /** Progress tracks behind rings and bars. */
    track: string;
    /** Sage green: main buttons, rings, positive points. */
    primary: string;
    onPrimary: string;
    /** Pale green: chips, the active tab, icon circles. */
    primaryTint: string;
    onPrimaryTint: string;
    /** Near-black button ("Did that step"). */
    dark: string;
    onDark: string;
    /** Terracotta: bosses, negative points, destructive actions. */
    danger: string;
    onDanger: string;
    dangerTint: string;
    onDangerTint: string;
    /** Amber: holiday mode, young quests, warning messages. */
    warning: string;
    warningTint: string;
    onWarningTint: string;
  };
  /** Day ratings on Home and the Stats dot grid. */
  ratings: Record<DayRating, string>;
};

// Sampled from the designs in `designs/` (29 Nov 2026).
const light: Theme = {
  scheme: "light",
  colors: {
    background: "#F6F3EE",
    surface: "#FFFFFF",
    field: "#FBFAF7",
    panel: "#E5DFD5",
    text: "#2E2A25",
    // The designs use #6B645B; a shade darker so it stays readable on `panel`.
    textMuted: "#635C54",
    border: "#E5DFD5",
    track: "#EFEAE2",
    primary: "#4E7D63",
    onPrimary: "#FFFFFF",
    primaryTint: "#E3EDE6",
    onPrimaryTint: "#3A6650",
    dark: "#2E2A25",
    onDark: "#FFFFFF",
    danger: "#B5523C",
    onDanger: "#FFFFFF",
    dangerTint: "#F8E4DE",
    onDangerTint: "#9C4330",
    warning: "#D9A441",
    warningTint: "#FBEFD9",
    onWarningTint: "#5C4210",
  },
  ratings: { rough: "#D98C78", steady: "#D8D1C5", good: "#93B8A0", epic: "#4E7D63" },
};

// No dark designs exist. The same hues, darkened backgrounds and lightened accents.
const dark: Theme = {
  scheme: "dark",
  colors: {
    background: "#1C1A17",
    surface: "#262420",
    field: "#2E2B26",
    panel: "#34302A",
    text: "#F2EEE8",
    textMuted: "#B3ACA2",
    border: "#3A3631",
    track: "#3A3631",
    primary: "#8DBA9F",
    onPrimary: "#1C1A17",
    primaryTint: "#2A3A30",
    onPrimaryTint: "#B4D6C1",
    dark: "#F2EEE8",
    onDark: "#1C1A17",
    danger: "#E58B73",
    onDanger: "#1C1A17",
    dangerTint: "#3D2621",
    onDangerTint: "#F2B3A3",
    warning: "#E0B85C",
    warningTint: "#3A2F18",
    onWarningTint: "#F0D49A",
  },
  ratings: { rough: "#C9735F", steady: "#5A554D", good: "#6E9A7F", epic: "#A6D0B6" },
};

export const themes: Record<ColorScheme, Theme> = { light, dark };

/** 4 pt grid. */
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** The designs use very round cards and pill buttons. */
export const radius = { sm: 10, md: 16, lg: 28, pill: 999 } as const;

/** Font families as registered with `useFonts` in the root layout. */
export const fonts = {
  regular: "Nunito_400Regular",
  semiBold: "Nunito_600SemiBold",
  bold: "Nunito_700Bold",
  extraBold: "Nunito_800ExtraBold",
} as const;

export const typeScale = {
  /** "Good evening, William". */
  display: { fontFamily: fonts.extraBold, fontSize: 30, lineHeight: 36 },
  /** Screen titles: "Activities", "Putting off". */
  title: { fontFamily: fonts.extraBold, fontSize: 26, lineHeight: 32 },
  /** Card titles: "How was your day?", "Apprentice". */
  heading: { fontFamily: fonts.extraBold, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  /** Small caps labels: "LEVEL 7", "BODY". */
  overline: {
    fontFamily: fonts.extraBold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  label: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
} as const;
