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
  /** A free-text answer to a follow-up question (`0003_answer_notes`). */
  answerNoteMax: 300,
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
  /** A quest older than this many days is a "Big one" (red on Home; boss fights in M12). */
  bossAgeDays: 14,
  /** Holiday mode: the longest a holiday can be. */
  holidayMaxDays: 60,
  /** Reminders scheduled ahead, and how far ahead to look (holidays skip days). */
  remindersAhead: 14,
  reminderLookaheadDays: 14 + 60,
  /** Home: quests under "Waiting for you", and activity suggestions. */
  homeQuests: 2,
  homeSuggestions: 12,
} as const;
