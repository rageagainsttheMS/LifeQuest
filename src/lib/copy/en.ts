/**
 * Every piece of user-facing text in the app, in one place. Components import `copy` and never
 * contain readable string literals (ESLint enforces this in `src/app` and `src/components`).
 *
 * Text that depends on a value is a function, so the wording stays here and stays typed. Text you
 * write yourself (activity names, messages, questions, quest names) is data, not copy.
 */

/** "+30" or "−20", with a real minus sign. */
function points(n: number): string {
  return n < 0 ? `−${Math.abs(n)}` : `+${n}`;
}

export const copy = {
  common: {
    appName: "Life Quest",
    close: "Close",
    back: "Back",
    cancel: "Cancel",
    save: "Save",
    retry: "Try again",
    loading: "Loading",
    loadFailed: "Couldn't load this. Try again.",
    points,
  },

  time: {
    /** "21:00" → "9:00 pm", as in the Settings design. */
    label: (time: string) => {
      const [hour, minute] = time.split(":").map(Number);
      const h12 = hour % 12 === 0 ? 12 : hour % 12;
      return `${h12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
    },
    change: "Change",
    pickerConfirm: "OK",
    pickerCancel: "Cancel",
  },

  notifications: {
    channelName: "Daily check-in",
    channelDescription: "The evening reminder to check in.",
    reminderTitle: "What did you do today?",
    reminderBody: "A minute to look back, then rest.",
    morningChannelName: "Morning nudge",
    morningChannelDescription: "A morning reminder of what you could do today.",
    morningTitle: "Morning!",
    morningBody: "Have a look at some positive activities and quests you can do today.",
  },

  onboarding: {
    next: "Next",
    back: "Back",
    step: (n: number, of: number) => `Step ${n} of ${of}`,
    name: {
      title: "Welcome to Life Quest",
      body: "One check-in a day, points for what you did, and a character that grows with you. Setting up takes about a minute.",
      label: "What should we call you?",
      placeholder: "Your first name",
    },
    time: {
      title: "When should we ask about your day?",
      body: "Each evening a reminder asks “What did you do today?”. Pick a time when the day is mostly done.",
      label: "Check-in reminder",
      permissionNote:
        "Next, your phone will ask whether Life Quest can send notifications. Allow it so the reminder can reach you.",
    },
    nourishing: {
      title: "Three things you want to do more of",
      body: "Each earns XP when you tick it at check-in. You can change them, and add more, any time.",
      placeholders: ["Went for a run", "Meditated", "Cooked at home"],
    },
    draining: {
      title: "One habit to break",
      body: "It costs XP when you log it, but never a level. Write the message kindly: it's for you.",
      placeholders: ["Doomscrolled past midnight"],
    },
    starter: {
      number: (n: number) => `${n}`,
      name: "Name",
      points: "Points",
      message: "Message when you log it (optional)",
      successPlaceholder: "Your future self just high-fived you.",
      warningPlaceholder: "Sleep is your superpower. Phone in the other room tonight?",
      needsNames: "Give each one a name.",
    },
    ready: {
      title: "You're ready",
      greeting: (name: string) => (name ? `You're ready, ${name}` : "You're ready"),
      body: (time: string) =>
        `At ${time} each evening, Life Quest asks what you did. Tick it off, and watch your level grow.`,
      start: "Start playing",
      level: "Lv 1",
    },
    saveFailed: "Couldn't save that. Try again.",
  },

  checkIn: {
    close: "Close",
    title: "What did you do today?",
    editTitle: "Today's check-in",
    picked: (n: number) => `${n} picked`,
    nothingNotable: "Nothing notable today",
    nothingNotableTitle: "Nothing notable today?",
    nothingNotableBody: "Your streak keeps going. No XP today, and that's fine.",
    nothingNotableConfirm: "Save",
    search: "Search activities",
    noMatches: "No activities match.",
    noActivities: "You have no activities yet. Add some in the Activities tab.",
    tally: (xp: number) => `${xp < 0 ? "−" : "+"}${Math.abs(xp)} XP`,
    nextQuests: "Next: your quests",
    seeYourDay: "See your day",
    saveFailed: "Couldn't save your check-in. Try again.",
    progress: (step: number, of: number) => `Step ${step} of ${of}`,
    row: (name: string, xp: string, ticked: boolean) =>
      `${name}, ${xp} XP${ticked ? ", ticked" : ""}`,

    popup: {
      quickOnes: "A couple of quick ones",
      yes: "Yes",
      no: "No",
      save: "Save",
      untick: "I didn't do this",
      notePlaceholder: "Add a note (optional)",
      noteLabel: (question: string) => `Note for: ${question}`,
      xp: (xp: string) => `${xp} XP`,
    },

    quests: {
      title: "Your quests",
      body: "Any progress on these? Answering keeps the board moving.",
      age: (days: number, xp: number) =>
        `${days === 0 ? "Added today" : days === 1 ? "1 day" : `${days} days`} · ${xp} XP`,
      nextStep: (step: string) => `Next tiny step: ${step}`,
      done: "Done",
      piece: "Did a piece",
      notToday: "Not today",
      splitTitle: "Split it into steps",
      splitHelp: "The first is the piece you did. Add at least one more.",
      firstStep: "The piece you did",
      laterStep: (n: number) => `Step ${n}`,
      addStep: "+ Add a step",
      splitNeeded: "Name the piece you did and at least one more step.",
    },

    summary: {
      today: "Today",
      xp: (xp: number) => `${xp < 0 ? "−" : "+"}${Math.abs(xp)} XP`,
      noXp: "No XP today",
      nothingNotableBody: "Rest days count too. Your streak keeps going.",
      level: (n: number) => `Level ${n}`,
      progress: (into: number, needed: number, toGo: number) =>
        `${into} of ${needed} XP · ${toGo} to go`,
      streak: (days: number) => `${days}-day streak`,
      questDone: (name: string) => `Finished: ${name}`,
      questStep: (name: string) => `A step on: ${name}`,
      questXp: (xp: number) => `+${xp} XP`,
      done: "Done",
      edit: "Edit today's check-in",
    },

    levelUp: {
      title: "Level up!",
      level: (n: number) => `Level ${n}`,
      newTitle: (title: string) => `You're now ${/^[AEIOU]/.test(title) ? "an" : "a"} ${title}`,
      continue: "Keep going",
    },
  },

  quests: {
    title: "Putting off",
    subtitle: "Each day you wait, finishing is worth a little more.",
    addPlaceholder: "Something you keep postponing…",
    add: "Add",
    xp: (xp: number) => `${xp} XP`,
    age: (days: number) => (days === 0 ? "Added today" : days === 1 ? "1 day" : `${days} days`),
    steps: (done: number, total: number) =>
      done === 0
        ? `${total} steps`
        : done === 1
          ? "one step done"
          : `${done} of ${total} steps done`,
    pinned: "Pinned",
    due: (date: string) => `due ${date}`,
    overdue: (date: string) => `was due ${date}`,
    nextStep: "Next tiny step: ",
    didStep: "Did that step",
    split: "Split",
    empty: "Nothing on the board. Add the things you keep putting off, and finishing them pays XP.",
    finished: (n: number) => `Finished · ${n}`,
    show: "Show",
    hide: "Hide",
    finishedRow: (date: string, xp: number) => `${date} · +${xp} XP`,
    failed: "Couldn't save that. Try again.",
    card: (name: string, detail: string, xp: number) => `${name}, ${detail}, ${xp} XP`,

    sheet: {
      title: "Quest",
      name: "Name",
      reward: "Reward",
      rewardLess: "Smaller reward",
      rewardMore: "Bigger reward",
      rewardHelp: "Paid when it's done. Steps pay their share of it as you go.",
      deadline: "Deadline (optional)",
      noDeadline: "No deadline",
      setDeadline: "Set a deadline",
      clearDeadline: "Remove",
      steps: "Steps",
      stepsHelp: "Break it into tiny steps. Each one pays its share when you do it.",
      doneSteps: (n: number) => (n === 1 ? "1 step done" : `${n} steps done`),
      stepPlaceholder: "Call and book a time",
      addStep: "+ Add a step",
      removeStep: "Remove step",
      moveStep: "Drag to reorder",
      pin: "Ask about it every night",
      pinHelp: "Pinned quests come first at check-in.",
      save: "Save",
      markDone: "Mark it done",
      archive: "Remove from the board",
      archiveTitle: "Remove this quest?",
      archiveBody: "It leaves the board. Any XP it already paid stays.",
      errors: {
        name: "Give it a name.",
        step: "Name each step, or remove it.",
      },
    },

    celebrate: {
      done: "Done!",
      step: "One step closer",
      xp: (xp: number) => `+${xp} XP`,
      levelUp: (level: number) => `Level up! You're level ${level}`,
      continue: "Nice",
    },
  },

  settings: {
    reminder: {
      label: "Daily check-in reminder",
      change: "Change",
      paused: (from: string, to: string) => `Paused ${from} – ${to}`,
      noPermission:
        "Notifications are off for Life Quest, so no reminder will arrive. Turn them on in your phone's settings.",
    },
    morning: {
      label: "Morning nudge",
      help: "A reminder of activities and quests you could do today.",
    },
    holiday: {
      title: "Holiday mode",
      subtitle: "No check-ins while you're away",
      threeDays: "3 days",
      oneWeek: "1 week",
      twoWeeks: "2 weeks",
      custom: "Custom",
      from: "From",
      until: "Until",
      summaryLead: (days: number) => (days === 1 ? "1 day off." : `${days} days off.`),
      summary: (back: string) =>
        ` Check-ins start again on ${back}. Your streak and quest bounties are paused, not lost.`,
      problems: {
        starts_in_past: "A holiday can't start before today.",
        ends_before_start: "The holiday has to end on or after the day it starts.",
        too_long: "A holiday can be up to 60 days.",
        overlaps: "That overlaps another holiday.",
      },
    },
    questsPerNight: "Quests asked each night",
    fewerQuests: "Fewer quests",
    moreQuests: "More quests",
    name: "Your name",
    namePlaceholder: "For the greeting on Home",
    appearance: "Appearance",
    system: "System",
    light: "Light",
    dark: "Dark",
    backup: "Back up",
    restore: "Restore",
    backupHelp:
      "Back up saves everything to one file, and you choose where it goes, such as Google Drive. Restore replaces everything on this phone with a backup.",
    backupTitle: "Life Quest backup",
    restoreTitle: "Replace everything with this backup?",
    restoreBody: (checkIns: number, activities: number, quests: number, last: string | null) =>
      `It has ${checkIns} ${checkIns === 1 ? "check-in" : "check-ins"}, ${activities} ${
        activities === 1 ? "activity" : "activities"
      } and ${quests} ${quests === 1 ? "quest" : "quests"}${
        last ? `, last check-in ${last}` : ""
      }. Everything on this phone now will be replaced.`,
    restoreConfirm: "Replace",
    restored: "Restored. Everything is back.",
    backupFailed: "Couldn't make the backup. Try again.",
    restoreProblems: {
      not_a_backup: "That file isn't a Life Quest backup.",
      newer_app: "That backup is from a newer version of Life Quest. Update the app, then restore.",
      corrupt: "That backup is damaged, so nothing was changed.",
      unreadable: "Couldn't read that file.",
    },
    saveFailed: "Couldn't save that. Try again.",
    dev: {
      seed: "Developer: add a year of sample data",
      seedTitle: "Add a year of sample data?",
      seedBody:
        "Only on an install with no check-ins. For checking speed; restore a backup or reinstall to undo.",
      seedConfirm: "Add it",
      seeded: "A year of sample data was added.",
      seedFailed: "Only works on an install with no check-ins.",
    },
    version: (v: string) => `Life Quest ${v}`,
  },

  titles: {
    novice: "Novice",
    apprentice: "Apprentice",
    adventurer: "Adventurer",
    hero: "Hero",
    legend: "Legend",
  },

  home: {
    greeting: (part: "morning" | "afternoon" | "evening", name: string) =>
      `Good ${part}${name ? `, ${name}` : ""}`,
    level: (n: number) => `Level ${n}`,
    progress: (into: number, needed: number, toGo: number) =>
      `${into} of ${needed} XP · ${toGo} to go`,
    levelA11y: (level: number, into: number, needed: number) =>
      `Level ${level}, ${into} of ${needed} XP`,
    streak: (days: number) => `${days}-day streak`,
    checkIn: {
      title: "How was your day?",
      body: "A minute to look back, then rest.",
      start: "Start check-in",
    },
    done: {
      title: "Checked in today",
      body: (xp: string) => `${xp} today. Rest well.`,
      noXp: "Rest days count too. Your streak keeps going.",
      edit: "Edit today's check-in",
    },
    holiday: {
      title: "You're on holiday",
      body: (back: string) =>
        `Back on ${back}. No check-ins needed, and your streak is paused, not lost.`,
    },
    waiting: "Waiting for you",
    seeAll: "See all",
    suggestions: {
      title: "Still time today",
      daysAgo: (n: number | null) =>
        n === null ? "Not yet" : n === 1 ? "Yesterday" : `${n} days ago`,
      xp: (xp: string) => `${xp} XP`,
      a11y: (name: string, when: string, xp: string) => `${name}, ${when}, ${xp} XP. Check in`,
    },
    loadFailed: "Couldn't load your day. Try again.",
  },

  dates: {
    weekdaysLong: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    monthsLong: [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ],
    weekdaysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    monthsShort: [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ],
  },

  activities: {
    add: "Add an activity",
    noCategory: "Other",
    archived: (n: number) => `Archived · ${n}`,
    showArchived: "Show",
    hideArchived: "Hide",
    emptyTitle: "No activities yet",
    emptyBody:
      "Add the things you want to do more of, and the habits you want to break. Each one earns or costs XP when you log it.",
    manageCategories: "Edit categories",

    editor: {
      newTitle: "New activity",
      editTitle: "Edit activity",
      name: "Name",
      namePlaceholder: "Went for a run",
      icon: "Icon",
      nourishing: "Nourishing",
      draining: "Draining",
      pointsLabel: "Points",
      decrease: "Fewer points",
      increase: "More points",
      successMessage: "Success message when you log it",
      warningMessage: "Warning message when you log it",
      successPlaceholder: "Your future self just high-fived you.",
      warningPlaceholder: "Sleep is your superpower. Phone in the other room tonight?",
      category: "Category",
      noCategory: "None",
      newCategory: "+ New",
      newCategoryPlaceholder: "Body",
      addCategory: "Add",
      questions: "Follow-up questions",
      questionsHelp:
        "Asked right after you log this. Answer Yes or No, add a note, or both. Answers are saved to its history.",
      questionPlaceholder: "Did you run 5 km or more?",
      addQuestion: "+ Add a question",
      removeQuestion: "Remove question",
      moveQuestion: "Drag to reorder",
      moveUp: "Move up",
      moveDown: "Move down",
      archive: "Archive activity",
      archiveBody:
        "It disappears from your check-in and this list. Its history stays, and you can bring it back.",
      restore: "Bring back",
      errors: {
        name: "Give it a name.",
        question: "Write the question, or remove it.",
        saveFailed: "Couldn't save this activity. Try again.",
      },
    },

    categories: {
      title: "Categories",
      help: "Drag to reorder. Removing a category keeps its activities, with no category.",
      empty: "No categories yet. Add one when you edit an activity.",
      remove: "Remove",
      removeTitle: (name: string) => `Remove ${name}?`,
      removeBody: "Its activities stay, with no category.",
      rename: "Rename",
      done: "Done",
    },

    history: {
      subtitle: (category: string | null, xp: number) =>
        `${category ? `${category} · ` : ""}${points(xp)} XP each time`,
      edit: "Edit",
      thisMonth: "this month",
      timesThisMonth: (n: number) => `${n}×`,
      xpEarned: "XP earned",
      answersTitle: (n: number) => `Follow-up answers · last ${n} ${n === 1 ? "time" : "times"}`,
      yesOf: (yes: number, of: number) => `${yes} of ${of} yes`,
      title: "History",
      answer: (question: string, yes: boolean) => `${question}: ${yes ? "Yes" : "No"}`,
      note: (question: string, note: string) => `${question}: “${note}”`,
      empty: "Not logged yet. Each day you tick it at check-in shows up here.",
      archivedNote: "Archived. It isn't in your check-in.",
    },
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
    addActivity: "Add an activity",
    activityRow: (name: string, xp: number) => `${name}, ${points(xp)} XP`,
    icon: (name: string) => `Icon ${name}`,
  },
} as const;
