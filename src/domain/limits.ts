/**
 * Every tunable number in one place. Where the database also checks a value, the comment names the
 * migration so the two stay in step.
 */
export const LIMITS = {
  /** Your first name on Home ("Good evening, William"). */
  nameMax: 40,
  /** Activity editor. The database only checks that points aren't 0 (`0001_core`). */
  activityNameMax: 60,
  messageMax: 200,
  questionMax: 100,
  questionsMax: 10,
  pointsMax: 500,
  pointsStep: 5,
  categoryNameMax: 30,
  /** Activity history: "Follow-up answers · last 14 times". */
  historyWindow: 14,
  /** Settings → "Quests asked each night". */
  questsPerNightMax: 5,
  /** Quest Board. A new quest's reward starts at the default; the stepper moves in steps. */
  questNameMax: 80,
  questRewardDefault: 50,
  questRewardStep: 10,
  questRewardMax: 500,
  /** Length of one quest step ("call and book a time"). */
  questStepMax: 80,
  /** Most steps a quest can be split into. */
  questStepsMax: 10,
} as const;
