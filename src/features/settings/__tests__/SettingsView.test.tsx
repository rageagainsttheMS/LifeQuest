import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { DEFAULT_SETTINGS } from "@/domain/settings";
import { copy } from "@/lib/copy/en";
import { ThemeProvider } from "@/lib/theme/ThemeProvider";
import { SettingsView } from "../SettingsView";

// The Material pickers are native; show their values as text.
jest.mock("@/components/TimeField", () => {
  const { Text } = jest.requireActual("react-native");
  return { TimeField: ({ value }: { value: string }) => <Text>{`picker ${value}`}</Text> };
});
jest.mock("@/components/DateField", () => {
  const { Text } = jest.requireActual("react-native");
  return { DateField: ({ display }: { display: string }) => <Text>{`date ${display}`}</Text> };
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
const text = copy.settings;
const christmas = { id: 4, startDay: "2026-12-21", endDay: "2027-01-03", endedEarlyOn: null };

const props = {
  settings: { ...DEFAULT_SETTINGS, name: "William", onboardingDone: true },
  holiday: null,
  today: TODAY,
  notificationsAllowed: true,
  busy: false,
  version: "1.0.0",
  onBack: jest.fn(),
  onChange: jest.fn(),
  onSetHoliday: jest.fn(),
  onEndHoliday: jest.fn(),
  onBackup: jest.fn(),
  onRestore: jest.fn(),
};

describe("SettingsView", () => {
  it("shows the reminder time", async () => {
    await inTheme(<SettingsView {...props} />);
    expect(screen.getByText("9:00 pm")).toBeTruthy();
    expect(screen.queryByText(/Paused/)).toBeNull();
    expect(screen.queryByText(text.reminder.noPermission)).toBeNull();
  });

  it("has the morning nudge on at 9 am by default, and turns it off", async () => {
    const onChange = jest.fn();
    await inTheme(<SettingsView {...props} onChange={onChange} />);
    expect(screen.getByText(text.morning.label)).toBeTruthy();
    expect(screen.getByText("picker 09:00")).toBeTruthy();
    await fireEvent(screen.getByRole("switch", { name: text.morning.label }), "valueChange", false);
    expect(onChange).toHaveBeenCalledWith({ morningEnabled: false });
  });

  it("hides the morning time when the nudge is off", async () => {
    await inTheme(
      <SettingsView {...props} settings={{ ...props.settings, morningEnabled: false }} />,
    );
    expect(screen.queryByText("picker 09:00")).toBeNull();
  });

  it("warns when notifications are off", async () => {
    await inTheme(<SettingsView {...props} notificationsAllowed={false} />);
    expect(screen.getByText(text.reminder.noPermission)).toBeTruthy();
  });

  it("starts a week's holiday from today when switched on", async () => {
    const onSetHoliday = jest.fn();
    await inTheme(<SettingsView {...props} onSetHoliday={onSetHoliday} />);
    await fireEvent.press(screen.getByRole("checkbox", { name: text.holiday.title }));
    expect(onSetHoliday).toHaveBeenCalledWith({
      startDay: TODAY,
      endDay: "2026-12-05",
      endedEarlyOn: null,
    });
  });

  it("matches the design with a holiday on: paused line, 2 weeks picked, the summary", async () => {
    await inTheme(<SettingsView {...props} holiday={christmas} />);
    expect(screen.getByText("Paused Mon 21 Dec – Sun 3 Jan")).toBeTruthy();
    expect(screen.getByRole("radio", { name: text.holiday.twoWeeks })).toBeSelected();
    expect(screen.getByText("14 days off.")).toBeTruthy();
    expect(screen.getByText(/Check-ins start again on Mon 4 Jan/)).toBeTruthy();
  });

  it("changes the length, keeping the start", async () => {
    const onSetHoliday = jest.fn();
    await inTheme(<SettingsView {...props} holiday={christmas} onSetHoliday={onSetHoliday} />);
    await fireEvent.press(screen.getByRole("radio", { name: text.holiday.threeDays }));
    expect(onSetHoliday).toHaveBeenCalledWith(
      { startDay: "2026-12-21", endDay: "2026-12-23", endedEarlyOn: null },
      4,
    );
  });

  it("shows From and Until for a custom holiday", async () => {
    await inTheme(<SettingsView {...props} holiday={christmas} />);
    expect(screen.queryByText("date Mon 21 Dec")).toBeNull();
    await fireEvent.press(screen.getByRole("radio", { name: text.holiday.custom }));
    expect(screen.getByText("date Mon 21 Dec")).toBeTruthy();
    expect(screen.getByText("date Sun 3 Jan")).toBeTruthy();
  });

  it("ends the holiday when switched off", async () => {
    const onEndHoliday = jest.fn();
    await inTheme(<SettingsView {...props} holiday={christmas} onEndHoliday={onEndHoliday} />);
    await fireEvent.press(screen.getByRole("checkbox", { name: text.holiday.title }));
    expect(onEndHoliday).toHaveBeenCalledWith(4);
  });

  it("changes quests per night within 1 to 5, and the theme", async () => {
    const onChange = jest.fn();
    await inTheme(
      <SettingsView
        {...props}
        settings={{ ...props.settings, questsPerNight: 5 }}
        onChange={onChange}
      />,
    );
    await fireEvent.press(screen.getByRole("button", { name: text.moreQuests }));
    expect(onChange).toHaveBeenLastCalledWith({ questsPerNight: 5 });
    await fireEvent.press(screen.getByRole("button", { name: text.fewerQuests }));
    expect(onChange).toHaveBeenLastCalledWith({ questsPerNight: 4 });
    await fireEvent.press(screen.getByRole("radio", { name: text.dark }));
    expect(onChange).toHaveBeenLastCalledWith({ theme: "dark" });
  });

  it("saves the name when you finish typing", async () => {
    const onChange = jest.fn();
    await inTheme(<SettingsView {...props} onChange={onChange} />);
    const field = screen.getByLabelText(text.name);
    await fireEvent.changeText(field, " Will ");
    await fireEvent(field, "endEditing");
    expect(onChange).toHaveBeenCalledWith({ name: "Will" });
  });

  it("offers Back up and Restore, and hides what isn't built yet", async () => {
    const onBackup = jest.fn();
    const onRestore = jest.fn();
    await inTheme(<SettingsView {...props} onBackup={onBackup} onRestore={onRestore} />);
    await fireEvent.press(screen.getByRole("button", { name: text.backup }));
    await fireEvent.press(screen.getByRole("button", { name: text.restore }));
    expect(onBackup).toHaveBeenCalled();
    expect(onRestore).toHaveBeenCalled();
    expect(screen.queryByText(/Snooze/)).toBeNull();
    expect(screen.queryByText(/Combo/)).toBeNull();
    expect(screen.getByText("Life Quest 1.0.0")).toBeTruthy();
  });
});
