import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { QuestSummary } from "@/db/repos/quests";
import { copy } from "@/lib/copy/en";
import { ThemeProvider } from "@/lib/theme/ThemeProvider";
import { Celebration } from "../Celebration";
import { QuestBoardView } from "../QuestBoardView";
import { QuestSheet } from "../QuestSheet";

// The Material date picker is native.
jest.mock("@/components/DateField", () => {
  const { Text } = jest.requireActual("react-native");
  return { DateField: ({ display }: { display: string }) => <Text>{display}</Text> };
});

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

const TODAY = "2026-11-29";
const text = copy.quests;

const quest = (id: number, overrides: Partial<QuestSummary> = {}): QuestSummary => ({
  id,
  name: `Quest ${id}`,
  baseReward: 60,
  createdDay: "2026-11-20",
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

const dentist = quest(1, {
  name: "Book the dentist",
  createdDay: "2026-11-13",
  baseReward: 90,
  stepsTotal: 3,
  stepsDone: 1,
  xpPaid: 30,
  nextStep: "call and book a time",
  steps: [
    { id: 11, text: "find the number", done: true },
    { id: 12, text: "call and book a time", done: false },
    { id: 13, text: "go", done: false },
  ],
});
const tax = quest(2, { name: "Sort the tax return" });

const boardProps = {
  finished: [],
  today: TODAY,
  failed: false,
  busy: false,
  onRetry: jest.fn(),
  onAdd: jest.fn(),
  onOpen: jest.fn(),
  onDidStep: jest.fn(),
  onSplit: jest.fn(),
};

describe("QuestBoardView", () => {
  it("shows the board as in the design", async () => {
    await inTheme(<QuestBoardView {...boardProps} quests={[tax, dentist]} />);
    expect(screen.getByText(text.title)).toBeTruthy();
    expect(screen.getByText("16 days · one step done")).toBeTruthy();
    // Both are worth 60: the dentist is 90 less the 30 its first step paid.
    expect(screen.getAllByText("60 XP")).toHaveLength(2);
    expect(screen.getByText("call and book a time")).toBeTruthy();
  });

  it("adds a quest from the quick-add field", async () => {
    const onAdd = jest.fn();
    await inTheme(<QuestBoardView {...boardProps} quests={[]} onAdd={onAdd} />);
    expect(screen.getByRole("button", { name: text.add })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText(text.addPlaceholder), " Call Grandma ");
    await fireEvent.press(screen.getByRole("button", { name: text.add }));
    expect(onAdd).toHaveBeenCalledWith("Call Grandma");
  });

  it("does the next step or splits from the card", async () => {
    const onDidStep = jest.fn();
    const onSplit = jest.fn();
    await inTheme(
      <QuestBoardView {...boardProps} quests={[dentist]} onDidStep={onDidStep} onSplit={onSplit} />,
    );
    await fireEvent.press(screen.getByRole("button", { name: text.didStep }));
    expect(onDidStep).toHaveBeenCalledWith(dentist);
    await fireEvent.press(screen.getByRole("button", { name: text.split }));
    expect(onSplit).toHaveBeenCalledWith(dentist);
  });

  it("shows the empty state", async () => {
    await inTheme(<QuestBoardView {...boardProps} quests={[]} />);
    expect(screen.getByText(text.empty)).toBeTruthy();
  });

  it("keeps finished quests folded away until asked", async () => {
    await inTheme(
      <QuestBoardView
        {...boardProps}
        quests={[]}
        finished={[{ id: 9, name: "Call Grandma", xpEarned: 40, doneDay: "2026-11-28" }]}
      />,
    );
    expect(screen.queryByText("Call Grandma")).toBeNull();
    await fireEvent.press(screen.getByText(text.show));
    expect(screen.getByText("Call Grandma")).toBeTruthy();
    expect(screen.getByText("28 Nov · +40 XP")).toBeTruthy();
  });
});

describe("QuestSheet", () => {
  const sheetProps = {
    splitting: false,
    busy: false,
    onSave: jest.fn(),
    onMarkDone: jest.fn(),
    onArchive: jest.fn(),
    onClose: jest.fn(),
  };
  const s = text.sheet;

  it("saves the details, unfinished steps and pin", async () => {
    const onSave = jest.fn();
    await inTheme(<QuestSheet {...sheetProps} quest={dentist} onSave={onSave} />);
    expect(screen.getByText(s.doneSteps(1) + ". " + s.stepsHelp)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: s.rewardMore }));
    await fireEvent(screen.getByLabelText(s.pin), "valueChange", true);
    await fireEvent.press(screen.getByRole("button", { name: s.save }));
    expect(onSave).toHaveBeenCalledWith({
      input: { name: "Book the dentist", baseReward: 100, deadline: null },
      steps: [
        { id: 12, text: "call and book a time" },
        { id: 13, text: "go" },
      ],
      pinned: true,
    });
  });

  it("opens Split with two blank steps on a quest that has none, and won't save them blank", async () => {
    const onSave = jest.fn();
    await inTheme(<QuestSheet {...sheetProps} quest={tax} splitting onSave={onSave} />);
    expect(screen.getAllByLabelText(/^Steps \d$/)).toHaveLength(2);
    await fireEvent.press(screen.getByRole("button", { name: s.save }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText(s.errors.step)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText("Steps 1"), "Find the forms");
    await fireEvent.changeText(screen.getByLabelText("Steps 2"), "Fill them in");
    await fireEvent.press(screen.getByRole("button", { name: s.save }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        steps: [{ text: "Find the forms" }, { text: "Fill them in" }],
      }),
    );
  });

  it("marks it done, and asks before removing it", async () => {
    const onMarkDone = jest.fn();
    const onArchive = jest.fn();
    const alert = jest.spyOn(Alert, "alert").mockImplementation((_t, _m, buttons) => {
      buttons?.find((b) => b.style === "destructive")?.onPress?.();
    });
    await inTheme(
      <QuestSheet {...sheetProps} quest={tax} onMarkDone={onMarkDone} onArchive={onArchive} />,
    );
    await fireEvent.press(screen.getByRole("button", { name: s.markDone }));
    expect(onMarkDone).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole("button", { name: s.archive }));
    expect(alert).toHaveBeenCalled();
    expect(onArchive).toHaveBeenCalled();
    alert.mockRestore();
  });

  it("won't save without a name", async () => {
    const onSave = jest.fn();
    await inTheme(<QuestSheet {...sheetProps} quest={tax} onSave={onSave} />);
    await fireEvent.changeText(screen.getByLabelText(s.name), " ");
    await fireEvent.press(screen.getByRole("button", { name: s.save }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText(s.errors.name)).toBeTruthy();
  });
});

describe("Celebration", () => {
  it("celebrates a finished quest with its XP and a level-up", async () => {
    const onClose = jest.fn();
    await inTheme(
      <Celebration
        info={{ name: "Book the dentist", xp: 108, done: true, newLevel: 8 }}
        onClose={onClose}
      />,
    );
    expect(screen.getByText(text.celebrate.done)).toBeTruthy();
    expect(screen.getByText("+108 XP")).toBeTruthy();
    expect(screen.getByText(text.celebrate.levelUp(8))).toBeTruthy();
    // The card's button and the backdrop both close it.
    const nice = screen.getAllByRole("button", { name: text.celebrate.continue });
    expect(nice).toHaveLength(2);
    await fireEvent.press(nice[1]);
    expect(onClose).toHaveBeenCalled();
  });

  it("is quieter for a step", async () => {
    await inTheme(
      <Celebration
        info={{ name: "Garage", xp: 20, done: false, newLevel: null }}
        onClose={jest.fn()}
      />,
    );
    expect(screen.getByText(text.celebrate.step)).toBeTruthy();
  });
});
