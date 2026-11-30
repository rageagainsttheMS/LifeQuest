import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { Activity, ActivityHistory, Category } from "@/db/repos/activities";
import { copy } from "@/lib/copy/en";
import { ThemeProvider } from "@/lib/theme/ThemeProvider";
import { ActivitiesView } from "../ActivitiesView";
import { ActivityEditor } from "../ActivityEditor";
import { ActivityHistoryView } from "../ActivityHistoryView";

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

const body: Category = { id: 1, name: "Body", sortOrder: 0 };

const run: Activity = {
  id: 1,
  name: "Went for a run",
  icon: "heart",
  points: 30,
  categoryId: 1,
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
  id: 2,
  name: "Doomscrolled past midnight",
  points: -20,
  categoryId: null,
  questions: [],
};

const listProps = {
  failed: false,
  onRetry: jest.fn(),
  onOpen: jest.fn(),
  onAdd: jest.fn(),
  onManageCategories: jest.fn(),
};

describe("ActivitiesView", () => {
  it("lists activities under their category with signed points", async () => {
    await inTheme(<ActivitiesView {...listProps} activities={[run, doom]} categories={[body]} />);
    expect(screen.getByText("Body")).toBeTruthy();
    expect(screen.getByText(copy.activities.noCategory)).toBeTruthy();
    expect(screen.getByText("+30")).toBeTruthy();
    expect(screen.getByText("−20")).toBeTruthy();
  });

  it("opens an activity when tapped", async () => {
    const onOpen = jest.fn();
    await inTheme(
      <ActivitiesView {...listProps} onOpen={onOpen} activities={[run]} categories={[body]} />,
    );
    await fireEvent.press(screen.getByText("Went for a run"));
    expect(onOpen).toHaveBeenCalledWith(run);
  });

  it("shows the empty state with an add button", async () => {
    const onAdd = jest.fn();
    await inTheme(<ActivitiesView {...listProps} onAdd={onAdd} activities={[]} categories={[]} />);
    expect(screen.getByText(copy.activities.emptyTitle)).toBeTruthy();
    // Both the round + and the big empty-state button add one.
    const buttons = screen.getAllByRole("button", { name: copy.activities.add });
    expect(buttons).toHaveLength(2);
    await fireEvent.press(buttons[1]);
    expect(onAdd).toHaveBeenCalled();
  });

  it("hides archived activities until asked", async () => {
    await inTheme(
      <ActivitiesView
        {...listProps}
        activities={[run, { ...doom, archived: true }]}
        categories={[body]}
      />,
    );
    expect(screen.queryByText("Doomscrolled past midnight")).toBeNull();
    await fireEvent.press(screen.getByText(copy.activities.showArchived));
    expect(screen.getByText("Doomscrolled past midnight")).toBeTruthy();
  });

  it("offers a retry when loading fails", async () => {
    const onRetry = jest.fn();
    await inTheme(
      <ActivitiesView
        {...listProps}
        failed
        onRetry={onRetry}
        activities={undefined}
        categories={undefined}
      />,
    );
    await fireEvent.press(screen.getByRole("button", { name: copy.common.retry }));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe("ActivityEditor", () => {
  const editorProps = {
    visible: true,
    categories: [body],
    busy: false,
    onCreateCategory: jest.fn(),
    onClose: jest.fn(),
  };
  const text = copy.activities.editor;

  it("saves an existing activity unchanged, with its question ids", async () => {
    const onSave = jest.fn();
    await inTheme(<ActivityEditor {...editorProps} activity={run} onSave={onSave} />);
    expect(screen.getByText(text.editTitle)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: copy.common.save }));
    expect(onSave).toHaveBeenCalledWith({
      name: "Went for a run",
      icon: "heart",
      points: 30,
      categoryId: 1,
      message: "Your future self just high-fived you.",
      questions: [
        { id: 10, text: "Did you run 5 km or more?" },
        { id: 11, text: "Did you stretch afterwards?" },
      ],
    });
  });

  it("flips the sign with Draining and steps by 5", async () => {
    const onSave = jest.fn();
    await inTheme(<ActivityEditor {...editorProps} activity={run} onSave={onSave} />);
    await fireEvent.press(screen.getByRole("radio", { name: text.draining }));
    await fireEvent.press(screen.getByRole("button", { name: text.decrease }));
    expect(screen.getByText("−25")).toBeTruthy();
    expect(screen.getByText(text.warningMessage)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: copy.common.save }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ points: -25 }));
  });

  it("won't save without a name", async () => {
    const onSave = jest.fn();
    await inTheme(<ActivityEditor {...editorProps} activity={null} onSave={onSave} />);
    expect(screen.getByText(text.newTitle)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: copy.common.save }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText(text.errors.name)).toBeTruthy();
  });

  it("adds a question and won't save it blank", async () => {
    const onSave = jest.fn();
    await inTheme(<ActivityEditor {...editorProps} activity={doom} onSave={onSave} />);
    await fireEvent.press(screen.getByText(text.addQuestion));
    await fireEvent.press(screen.getByRole("button", { name: copy.common.save }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText(text.errors.question)).toBeTruthy();
  });

  it("removes a question", async () => {
    const onSave = jest.fn();
    await inTheme(<ActivityEditor {...editorProps} activity={run} onSave={onSave} />);
    await fireEvent.press(screen.getAllByRole("button", { name: text.removeQuestion })[0]);
    await fireEvent.press(screen.getByRole("button", { name: copy.common.save }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ questions: [{ id: 11, text: "Did you stretch afterwards?" }] }),
    );
  });
});

describe("ActivityHistoryView", () => {
  const history: ActivityHistory = {
    entries: [
      {
        day: "2026-11-29",
        points: 30,
        answers: [
          { questionId: 10, answer: true },
          { questionId: 11, answer: false },
        ],
      },
      { day: "2026-11-28", points: 30, answers: [{ questionId: 10, answer: true }] },
    ],
    allQuestions: run.questions,
  };
  const viewProps = {
    categoryName: "Body",
    today: "2026-11-29",
    failed: false,
    onRetry: jest.fn(),
    onBack: jest.fn(),
    onEdit: jest.fn(),
  };
  const text = copy.activities.history;

  it("shows the header, counts and yes-rates", async () => {
    await inTheme(<ActivityHistoryView {...viewProps} activity={run} history={history} />);
    expect(screen.getByText("Body · +30 XP each time")).toBeTruthy();
    expect(screen.getByText("2×")).toBeTruthy();
    expect(screen.getByText("60")).toBeTruthy();
    expect(screen.getByText(text.answersTitle(2))).toBeTruthy();
    expect(screen.getByText("2 of 2 yes")).toBeTruthy();
    expect(screen.getByText("0 of 1 yes")).toBeTruthy();
  });

  it("lists each day with an answer chip per question", async () => {
    await inTheme(<ActivityHistoryView {...viewProps} activity={run} history={history} />);
    expect(screen.getByText("Sun 29 Nov")).toBeTruthy();
    expect(screen.getByText("Did you stretch afterwards?: No")).toBeTruthy();
    expect(screen.getAllByText("Did you run 5 km or more?: Yes")).toHaveLength(2);
  });

  it("shows notes under the day, and leaves a note-only answer out of the chips", async () => {
    const withNotes: ActivityHistory = {
      ...history,
      entries: [
        {
          day: "2026-11-29",
          points: 30,
          answers: [
            { questionId: 10, answer: true, note: "Along the river" },
            { questionId: 11, answer: null, note: "Only calves" },
          ],
        },
      ],
    };
    await inTheme(<ActivityHistoryView {...viewProps} activity={run} history={withNotes} />);
    expect(screen.getByText("Along the river")).toBeTruthy();
    expect(screen.getByText("Only calves")).toBeTruthy();
    expect(screen.getByText("Did you run 5 km or more?: Yes")).toBeTruthy();
    expect(screen.queryByText(/Did you stretch afterwards\?: (Yes|No)/)).toBeNull();
  });

  it("says so when it hasn't been logged yet", async () => {
    await inTheme(
      <ActivityHistoryView
        {...viewProps}
        activity={run}
        history={{ entries: [], allQuestions: [] }}
      />,
    );
    expect(screen.getByText(text.empty)).toBeTruthy();
  });

  it("opens the editor from Edit", async () => {
    const onEdit = jest.fn();
    await inTheme(
      <ActivityHistoryView {...viewProps} onEdit={onEdit} activity={run} history={history} />,
    );
    await fireEvent.press(screen.getByRole("button", { name: text.edit }));
    expect(onEdit).toHaveBeenCalled();
  });
});
