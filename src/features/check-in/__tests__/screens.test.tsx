import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { Activity } from "@/db/repos/activities";
import type { SaveCheckInResult } from "@/db/repos/checkIns";
import type { QuestSummary } from "@/db/repos/quests";
import { copy } from "@/lib/copy/en";
import { ThemeProvider } from "@/lib/theme/ThemeProvider";
import { ActivitiesStepView } from "../ActivitiesStepView";
import { emptyCheckIn, tick } from "../form";
import { QuestsStepView, splitReady } from "../QuestsStepView";
import { SummaryView } from "../SummaryView";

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

const run: Activity = {
  id: 1,
  name: "Went for a run",
  icon: "heart",
  points: 30,
  categoryId: null,
  sortOrder: 0,
  archived: false,
  message: "Your future self just high-fived you.",
  questions: [
    { id: 10, text: "Did you run 5 km or more?" },
    { id: 11, text: "Did you stretch afterwards?" },
  ],
};
const doom: Activity = {
  ...run,
  id: 3,
  name: "Doomscrolled past midnight",
  points: -20,
  message: "Sleep is your superpower.",
  questions: [],
};

const stepProps = {
  activities: [run, doom],
  categories: [],
  xp: 0,
  editing: false,
  hasQuests: true,
  busy: false,
  onTick: jest.fn(),
  onUntick: jest.fn(),
  onAnswer: jest.fn(),
  onNote: jest.fn(),
  onNothingNotable: jest.fn(),
  onNext: jest.fn(),
  onClose: jest.fn(),
};
const text = copy.checkIn;

describe("ActivitiesStepView", () => {
  it("ticks an activity and shows its message and questions straight away", async () => {
    const onTick = jest.fn();
    const { rerender } = await inTheme(
      <ActivitiesStepView {...stepProps} form={emptyCheckIn()} onTick={onTick} />,
    );
    await fireEvent.press(screen.getByRole("checkbox", { name: /Went for a run/ }));
    expect(onTick).toHaveBeenCalledWith(1);
    // The parent ticks it; draw again with it ticked.
    await rerender(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>
          <ActivitiesStepView
            {...stepProps}
            form={tick(emptyCheckIn(), 1)}
            xp={30}
            onTick={onTick}
          />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    expect(screen.getByText("Your future self just high-fived you.")).toBeTruthy();
    expect(screen.getByText(text.popup.quickOnes)).toBeTruthy();
    expect(screen.getAllByText("+30 XP").length).toBeGreaterThan(0);
  });

  it("records a yes answer from the popup", async () => {
    const onAnswer = jest.fn();
    await inTheme(
      <ActivitiesStepView {...stepProps} form={tick(emptyCheckIn(), 1)} onAnswer={onAnswer} />,
    );
    await fireEvent.press(screen.getByRole("checkbox", { name: /Went for a run/ }));
    await fireEvent.press(screen.getByRole("radio", { name: "Did you run 5 km or more? Yes" }));
    expect(onAnswer).toHaveBeenCalledWith(1, 10, true);
  });

  it("records a free-text note from the popup", async () => {
    const onNote = jest.fn();
    await inTheme(
      <ActivitiesStepView {...stepProps} form={tick(emptyCheckIn(), 1)} onNote={onNote} />,
    );
    await fireEvent.press(screen.getByRole("checkbox", { name: /Went for a run/ }));
    await fireEvent.changeText(
      screen.getByLabelText(text.popup.noteLabel("Did you run 5 km or more?")),
      "Along the river",
    );
    expect(onNote).toHaveBeenCalledWith(1, 10, "Along the river");
  });

  it("unticks from the popup", async () => {
    const onUntick = jest.fn();
    await inTheme(
      <ActivitiesStepView {...stepProps} form={tick(emptyCheckIn(), 3)} onUntick={onUntick} />,
    );
    await fireEvent.press(screen.getByRole("checkbox", { name: /Doomscrolled/ }));
    expect(screen.getByText("Sleep is your superpower.")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: text.popup.untick }));
    expect(onUntick).toHaveBeenCalledWith(3);
  });

  it("can't go on with nothing picked, but offers 'Nothing notable'", async () => {
    const onNothingNotable = jest.fn();
    const alert = jest.spyOn(Alert, "alert").mockImplementation((_t, _m, buttons) => {
      buttons?.find((b) => b.text === text.nothingNotableConfirm)?.onPress?.();
    });
    await inTheme(
      <ActivitiesStepView
        {...stepProps}
        form={emptyCheckIn()}
        onNothingNotable={onNothingNotable}
      />,
    );
    expect(screen.getByRole("button", { name: text.nextQuests })).toBeDisabled();
    await fireEvent.press(screen.getByText(text.nothingNotable));
    expect(onNothingNotable).toHaveBeenCalled();
    alert.mockRestore();
  });

  it("says 'See your day' when no quests are due, and shows the tally", async () => {
    await inTheme(
      <ActivitiesStepView
        {...stepProps}
        hasQuests={false}
        form={tick(emptyCheckIn(), 1)}
        xp={25}
      />,
    );
    expect(screen.getByRole("button", { name: text.seeYourDay })).toBeEnabled();
    expect(screen.getByText("+25 XP")).toBeTruthy();
    expect(screen.getByText(text.picked(1) + " · ")).toBeTruthy();
  });

  it("filters by search", async () => {
    await inTheme(<ActivitiesStepView {...stepProps} form={emptyCheckIn()} />);
    await fireEvent.changeText(screen.getByLabelText(text.search), "doom");
    expect(screen.queryByText("Went for a run")).toBeNull();
    expect(screen.getByText("Doomscrolled past midnight")).toBeTruthy();
  });
});

const quest = (overrides: Partial<QuestSummary> = {}): QuestSummary => ({
  id: 7,
  name: "Book the dentist",
  baseReward: 60,
  createdDay: "2026-11-13",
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

describe("QuestsStepView", () => {
  const questProps = {
    today: "2026-11-29",
    xp: 30,
    busy: false,
    onBack: jest.fn(),
    onFinish: jest.fn(),
  };

  it("shows each quest's age and reward, and records a choice", async () => {
    const onChoose = jest.fn();
    await inTheme(
      <QuestsStepView {...questProps} quests={[quest()]} choices={{}} onChoose={onChoose} />,
    );
    expect(screen.getByText("16 days · 60 XP")).toBeTruthy();
    await fireEvent.press(screen.getByRole("radio", { name: text.quests.done }));
    expect(onChoose).toHaveBeenCalledWith(7, { result: "done" });
  });

  it("asks for a split on 'Did a piece' of a quest with no steps, and waits for it", async () => {
    const onChoose = jest.fn();
    await inTheme(
      <QuestsStepView
        {...questProps}
        quests={[quest()]}
        choices={{ 7: { result: "step", split: ["Find the number", ""] } }}
        onChoose={onChoose}
      />,
    );
    expect(screen.getByText(text.quests.splitTitle)).toBeTruthy();
    expect(screen.getByRole("button", { name: text.seeYourDay })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText(text.quests.laterStep(2)), "Call");
    expect(onChoose).toHaveBeenCalledWith(7, {
      result: "step",
      split: ["Find the number", "Call"],
    });
  });

  it("shows the next step of a quest that has steps, with no split", async () => {
    await inTheme(
      <QuestsStepView
        {...questProps}
        quests={[quest({ stepsTotal: 3, stepsDone: 1, nextStep: "call and book a time" })]}
        choices={{ 7: { result: "step" } }}
        onChoose={jest.fn()}
      />,
    );
    expect(screen.getByText("Next tiny step: call and book a time")).toBeTruthy();
    expect(screen.queryByText(text.quests.splitTitle)).toBeNull();
  });

  it("splitReady needs two named steps", () => {
    expect(splitReady(quest(), { result: "step", split: ["A"] })).toBe(false);
    expect(splitReady(quest(), { result: "step", split: ["A", " "] })).toBe(false);
    expect(splitReady(quest(), { result: "step", split: ["A", "B"] })).toBe(true);
    expect(splitReady(quest(), { result: "done" })).toBe(true);
    expect(splitReady(quest({ stepsTotal: 2 }), { result: "step" })).toBe(true);
  });
});

describe("SummaryView", () => {
  const result: SaveCheckInResult = {
    day: "2026-11-29",
    kind: "activities",
    xpApplied: 25,
    netPoints: 25,
    questXp: 60,
    totalBefore: 1900,
    totalAfter: 1985,
    quests: [{ questId: 7, name: "Book the dentist", result: "done", xp: 60, done: true }],
  };

  it("sums up the day: XP, level, streak and quests", async () => {
    await inTheme(<SummaryView result={result} streak={12} onDone={jest.fn()} />);
    expect(screen.getByText("+85 XP")).toBeTruthy();
    expect(screen.getByText("Level 7")).toBeTruthy();
    expect(screen.getByText("Apprentice")).toBeTruthy();
    expect(screen.getByText("335 of 450 XP · 115 to go")).toBeTruthy();
    expect(screen.getByText("12-day streak")).toBeTruthy();
    expect(screen.getByText("Finished: Book the dentist")).toBeTruthy();
    expect(screen.queryByText(text.levelUp.title)).toBeNull();
  });

  it("plays the level-up first when you go up a level, naming a new title", async () => {
    const onDone = jest.fn();
    await inTheme(
      <SummaryView
        result={{ ...result, totalBefore: 1640, totalAfter: 1665, quests: [] }}
        streak={1}
        onDone={onDone}
      />,
    );
    expect(screen.getByText(text.levelUp.title)).toBeTruthy();
    expect(screen.getAllByText("Level 7").length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole("button", { name: text.levelUp.continue }));
    expect(screen.queryByText(text.levelUp.title)).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: text.summary.done }));
    expect(onDone).toHaveBeenCalled();
  });

  it("names the new title when it changes", async () => {
    // Level 5 (Apprentice) starts at 900 XP.
    await inTheme(
      <SummaryView
        result={{ ...result, totalBefore: 880, totalAfter: 920, quests: [] }}
        streak={1}
        onDone={jest.fn()}
      />,
    );
    expect(screen.getByText("You're now an Apprentice")).toBeTruthy();
  });

  it("is gentle on a 'Nothing notable' day", async () => {
    await inTheme(
      <SummaryView
        result={{
          ...result,
          kind: "nothing_notable",
          xpApplied: 0,
          questXp: 0,
          totalAfter: 1900,
          quests: [],
        }}
        streak={5}
        onDone={jest.fn()}
      />,
    );
    expect(screen.getByText(text.summary.noXp)).toBeTruthy();
    expect(screen.getByText(text.summary.nothingNotableBody)).toBeTruthy();
  });
});

describe("opening from a Home suggestion", () => {
  it("shows that activity's popup straight away", async () => {
    await inTheme(
      <ActivitiesStepView {...stepProps} form={tick(emptyCheckIn(), 1)} initialOpenId={1} />,
    );
    expect(screen.getByText("Your future self just high-fived you.")).toBeTruthy();
  });
});
