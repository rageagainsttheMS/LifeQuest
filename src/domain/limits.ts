/**
 * Every tunable number in one place. Where the database also checks a value, the comment names the
 * migration so the two stay in step.
 */
export const LIMITS = {
  /** Your first name on Home ("Good evening, William"). */
  nameMax: 40,
  /** Settings → "Quests asked each night". */
  questsPerNightMax: 5,
} as const;
