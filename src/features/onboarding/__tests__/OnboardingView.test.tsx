import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { OnboardingStep } from "@/domain/settings";
import { copy } from "@/lib/copy/en";
import { ThemeProvider } from "@/lib/theme/ThemeProvider";
import { OnboardingView } from "../OnboardingView";

// The Material time picker is native; show the time as text instead.
jest.mock("@/components/TimeField", () => {
  const { Text } = jest.requireActual("react-native");
  const { copy: c } = jest.requireActual("@/lib/copy/en");
  return { TimeField: ({ value }: { value: string }) => <Text>{c.time.label(value)}</Text> };
});

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function show(step: OnboardingStep, overrides: Partial<Parameters<typeof OnboardingView>[0]> = {}) {
  const props = {
    step,
    name: "",
    checkInTime: "21:00",
    busy: false,
    onSaveName: jest.fn(),
    onSaveTime: jest.fn(),
    onSaveStarters: jest.fn(),
    onBack: jest.fn(),
    onFinish: jest.fn(),
    ...overrides,
  };
  return {
    props,
    rendered: render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>
          <OnboardingView {...props} />
        </ThemeProvider>
      </SafeAreaProvider>,
    ),
  };
}

const next = () => fireEvent.press(screen.getByRole("button", { name: copy.onboarding.next }));
const backButton = () => screen.queryByRole("button", { name: copy.onboarding.back });

describe("name step", () => {
  it("saves your trimmed name, with no way back", async () => {
    const { props, rendered } = show("name");
    await rendered;
    expect(screen.getByText(copy.onboarding.name.title)).toBeTruthy();
    expect(backButton()).toBeNull();
    await fireEvent.changeText(screen.getByLabelText(copy.onboarding.name.label), " William ");
    await next();
    expect(props.onSaveName).toHaveBeenCalledWith("William");
  });

  it("lets you go on without a name", async () => {
    const { props, rendered } = show("name");
    await rendered;
    await next();
    expect(props.onSaveName).toHaveBeenCalledWith("");
  });
});

describe("time step", () => {
  it("shows 9:00 pm, explains the permission prompt and saves the time", async () => {
    const { props, rendered } = show("time");
    await rendered;
    expect(screen.getByText("9:00 pm")).toBeTruthy();
    expect(screen.getByText(copy.onboarding.time.permissionNote)).toBeTruthy();
    await next();
    expect(props.onSaveTime).toHaveBeenCalledWith("21:00");
  });

  it("goes back to the name", async () => {
    const { props, rendered } = show("time");
    await rendered;
    await fireEvent.press(backButton()!);
    expect(props.onBack).toHaveBeenCalledWith("name");
  });
});

describe("nourishing step", () => {
  it("asks for three, and won't go on until each has a name", async () => {
    const { props, rendered } = show("nourishing");
    await rendered;
    const names = screen.getAllByLabelText(/^Name \d$/);
    expect(names).toHaveLength(3);
    await fireEvent.changeText(names[0], "Went for a run");
    await next();
    expect(props.onSaveStarters).not.toHaveBeenCalled();
    expect(screen.getAllByText(copy.onboarding.starter.needsNames)).toHaveLength(2);

    await fireEvent.changeText(names[1], "Meditated");
    await fireEvent.changeText(names[2], "Cooked at home");
    await fireEvent.press(
      screen.getAllByRole("button", { name: copy.activities.editor.increase })[0],
    );
    await next();
    expect(props.onSaveStarters).toHaveBeenCalledWith(
      [
        { name: "Went for a run", magnitude: 15, message: "" },
        { name: "Meditated", magnitude: 10, message: "" },
        { name: "Cooked at home", magnitude: 10, message: "" },
      ],
      "positive",
    );
  });
});

describe("draining step", () => {
  it("asks for one habit at −10, with no way back", async () => {
    const { props, rendered } = show("draining");
    await rendered;
    expect(screen.getAllByLabelText(/^Name \d$/)).toHaveLength(1);
    expect(screen.getByText("−10")).toBeTruthy();
    expect(backButton()).toBeNull();
    await fireEvent.changeText(screen.getByLabelText("Name 1"), "Doomscrolled past midnight");
    await next();
    expect(props.onSaveStarters).toHaveBeenCalledWith(
      [{ name: "Doomscrolled past midnight", magnitude: 10, message: "" }],
      "negative",
    );
  });
});

describe("ready step", () => {
  it("greets you by name with your check-in time, then starts", async () => {
    const { props, rendered } = show("ready", { name: "William", checkInTime: "20:30" });
    await rendered;
    expect(screen.getByText("You're ready, William")).toBeTruthy();
    expect(screen.getByText(copy.onboarding.ready.body("8:30 pm"))).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: copy.onboarding.ready.start }));
    expect(props.onFinish).toHaveBeenCalled();
  });
});

describe("copy.time.label", () => {
  it.each([
    ["21:00", "9:00 pm"],
    ["00:05", "12:05 am"],
    ["12:30", "12:30 pm"],
    ["07:00", "7:00 am"],
  ])("%s is %s", (time, label) => expect(copy.time.label(time)).toBe(label));
});
