/**
 * Every piece of user-facing text in the app, in one place. Components import `copy` and never
 * contain readable string literals (ESLint enforces this in `src/app` and `src/components`).
 *
 * Text that depends on a value is a function, so the wording stays here and stays typed. Text you
 * write yourself (activity names, messages, questions, quest names) is data, not copy.
 */
export const copy = {
  common: {
    appName: "Life Quest",
    close: "Close",
    back: "Back",
    cancel: "Cancel",
    save: "Save",
    retry: "Try again",
  },

  tabs: {
    home: "Home",
    checkIn: "Check in",
    activities: "Activities",
    quests: "Quests",
  },

  screens: {
    home: "Home",
    checkIn: "What did you do today?",
    activities: "Activities",
    activity: "Activity",
    quests: "Putting off",
    stats: "Looking back",
    settings: "Settings",
    onboarding: "Welcome to Life Quest",
  },

  placeholder: {
    builtIn: (milestone: string) => `This screen is built in ${milestone}.`,
    finishSetup: "Start playing",
  },

  errorBoundary: {
    title: "Something went wrong",
    body: "The app hit a problem drawing this screen. Your data is safe on the phone.",
    retry: "Try again",
  },

  a11y: {
    openStats: "Looking back",
    openSettings: "Settings",
  },
} as const;
