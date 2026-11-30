import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { Activity } from "@/db/repos/activities";
import type { QuestSummary } from "@/db/repos/quests";
import { copy } from "@/lib/copy/en";
import { ThemeProvider } from "@/lib/theme/ThemeProvider";
import { HomeView } from "../HomeView";

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const inTheme = (ui: ReactElement) =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>{ui}</ThemeProvider>
    </SafeAreaProvider>,
  );

const EVENING = new Date(2026, 10, 29, 21, 0);
const text = copy.home;

const run: Activity = {
  id: 1,
  name: "Went for a run",
  icon: "heart",
  points: 30,
  categoryId: null,
  sortOrder: 0,
  archived: false,
  message: "",
  questions: [],
};

const quest = (
  id: number,
  name: string,
  createdDay: string,
  overrides: Partial<QuestSummary> = {},
): QuestSummary => ({
  id,
  name,
  baseReward: 60,
  createdDay,
  pinned: false,
  lastAskedDay: null,
  done: false,
  archived: false,
  stepsTotal: 0,
  stepsDone: 0,
  xpPaid: 0,
  deadline: null,
  nextStep: null,
  steps: [],
  ...overrides,
});

const props = {
  now: EVENING,
  name: "William",
  totalXp: 1990,
  streak: 12,
  checkedIn: null,
  holiday: null,
  suggestions: [],
  quests: [],
  onStartCheckIn: jest.fn(),
  onCheckInWith: jest.fn(),
  onOpenSettings: jest.fn(),
  onSeeAllQuests: jest.fn(),
};

describe("HomeView", () => {
  it("matches the design before tonight's check-in", async () => {
    const onStartCheckIn = jest.fn();
    await inTheme(<HomeView {...props} onStartCheckIn={onStartCheckIn} />);
    expect(screen.getByText("Sunday, 29 November")).toBeTruthy();
    expect(screen.getByText("Good evening, William")).toBeTruthy();
    expect(screen.getByText("Level 7")).toBeTruthy();
    expect(screen.getByText("Apprentice")).toBeTruthy();
    expect(screen.getByText("340 of 450 XP · 110 to go")).toBeTruthy();
    expect(screen.getByText("12-day streak")).toBeTruthy();
    expect(screen.getByText(text.checkIn.title)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: text.checkIn.start }));
    expect(onStartCheckIn).toHaveBeenCalled();
  });

  it("greets without a name and hides a zero streak", async () => {
    await inTheme(<HomeView {...props} name="" streak={0} now={new Date(2026, 10, 29, 8, 0)} />);
    expect(screen.getByText("Good morning")).toBeTruthy();
    expect(screen.queryByText(/day streak/)).toBeNull();
  });

  it("suggests your own activities, and checks in with one ticked", async () => {
    const onCheckInWith = jest.fn();
    await inTheme(
      <HomeView
        {...props}
        suggestions={[{ activity: run, daysAgo: 4 }]}
        onCheckInWith={onCheckInWith}
      />,
    );
    expect(screen.getByText(text.suggestions.title)).toBeTruthy();
    expect(screen.getByText("4 days ago")).toBeTruthy();
    expect(screen.getByText("+30 XP")).toBeTruthy();
    await fireEvent.press(screen.getByText("Went for a run"));
    expect(onCheckInWith).toHaveBeenCalledWith(1);
  });

  it("shows more than three suggestions to swipe through", async () => {
    const many = [1, 2, 3, 4, 5].map((id) => ({
      activity: { ...run, id, name: `Idea ${id}` },
      daysAgo: id,
    }));
    await inTheme(<HomeView {...props} suggestions={many} />);
    for (const s of many) expect(screen.getByText(s.activity.name)).toBeTruthy();
  });

  it("shows the waiting quests with a red dot for the big one, as in the design", async () => {
    const onSeeAllQuests = jest.fn();
    await inTheme(
      <HomeView
        {...props}
        quests={[
          quest(1, "Book the dentist", "2026-11-13", {
            baseReward: 90,
            stepsTotal: 3,
            stepsDone: 1,
            xpPaid: 30,
          }),
          quest(2, "Sort the tax return", "2026-11-20"),
        ]}
        onSeeAllQuests={onSeeAllQuests}
      />,
    );
    expect(screen.getByText(text.waiting)).toBeTruthy();
    expect(screen.getByText("16 days · one step done")).toBeTruthy();
    expect(screen.getByText("9 days")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: text.seeAll }));
    expect(onSeeAllQuests).toHaveBeenCalled();
  });

  it("after checking in, shows the day's XP and offers an edit, with no suggestions", async () => {
    const onStartCheckIn = jest.fn();
    await inTheme(
      <HomeView
        {...props}
        checkedIn={{ kind: "activities", xp: 25 }}
        suggestions={[{ activity: run, daysAgo: 4 }]}
        onStartCheckIn={onStartCheckIn}
      />,
    );
    expect(screen.getByText(text.done.title)).toBeTruthy();
    expect(screen.getByText(text.done.body("+25 XP"))).toBeTruthy();
    expect(screen.queryByText(text.suggestions.title)).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: text.done.edit }));
    expect(onStartCheckIn).toHaveBeenCalled();
  });

  it("is gentle after 'Nothing notable'", async () => {
    await inTheme(<HomeView {...props} checkedIn={{ kind: "nothing_notable", xp: 0 }} />);
    expect(screen.getByText(text.done.noXp)).toBeTruthy();
  });

  it("swaps the check-in card for the holiday card", async () => {
    await inTheme(
      <HomeView
        {...props}
        now={new Date(2026, 11, 25, 10, 0)}
        holiday={{ startDay: "2026-12-21", endDay: "2027-01-03", endedEarlyOn: null }}
        suggestions={[{ activity: run, daysAgo: 4 }]}
      />,
    );
    expect(screen.getByText(text.holiday.title)).toBeTruthy();
    expect(screen.getByText(text.holiday.body("Mon 4 Jan"))).toBeTruthy();
    expect(screen.queryByText(text.checkIn.start)).toBeNull();
    expect(screen.queryByText(text.suggestions.title)).toBeNull();
  });

  it("opens Settings", async () => {
    const onOpenSettings = jest.fn();
    await inTheme(<HomeView {...props} onOpenSettings={onOpenSettings} />);
    await fireEvent.press(screen.getByRole("button", { name: copy.a11y.openSettings }));
    expect(onOpenSettings).toHaveBeenCalled();
  });
});
