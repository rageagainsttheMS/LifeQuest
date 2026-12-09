import { z } from "zod";
import { LIMITS } from "./limits";

export type ThemePreference = "system" | "light" | "dark";

/** First launch (M4), in order. */
export const ONBOARDING_STEPS = ["name", "time", "nourishing", "draining", "ready"] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

/** "HH:MM", 24-hour clock. */
const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/**
 * Every setting with its default. Each one is stored as its own row in the `settings` table, so a
 * new setting needs no migration: an old database simply has no row and gets the default.
 */
export const settingsSchema = z.object({
  name: z.string().max(LIMITS.nameMax).default(""),
  checkInTime: timeOfDay.default("21:00"),
  /** The morning nudge to look at your activities and quests. */
  morningEnabled: z.boolean().default(true),
  morningTime: timeOfDay.default("09:00"),
  snoozeMinutes: z.union([z.literal(15), z.literal(60)]).default(15),
  questsPerNight: z.number().int().min(1).max(LIMITS.questsPerNightMax).default(3),
  /** Net points at which a day becomes Good and Epic (below 0 is Rough). */
  goodDayAt: z.number().int().min(1).default(50),
  epicDayAt: z.number().int().min(2).default(100),
  comboEnabled: z.boolean().default(true),
  comebackEnabled: z.boolean().default(true),
  theme: z.enum(["system", "light", "dark"]).default("system"),
  /** Set when first-launch setup (M4) is finished. */
  onboardingDone: z.boolean().default(false),
  /** The first-launch step you reached, so leaving the app part-way resumes there. */
  onboardingStep: z.enum(ONBOARDING_STEPS).default("name"),
});

export type Settings = z.infer<typeof settingsSchema>;
export type SettingKey = keyof Settings;

export const DEFAULT_SETTINGS: Settings = settingsSchema.parse({});

/**
 * Builds settings from stored values. A value that no longer fits the schema (say, from an older
 * app version) falls back to its default instead of failing the whole read.
 */
export function parseSettings(stored: Partial<Record<string, unknown>>): Settings {
  const result = { ...DEFAULT_SETTINGS } as Record<string, unknown>;
  for (const key of Object.keys(settingsSchema.shape) as SettingKey[]) {
    if (!(key in stored)) continue;
    const parsed = settingsSchema.shape[key].safeParse(stored[key]);
    if (parsed.success) result[key] = parsed.data;
  }
  return result as Settings;
}
