import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Pressable, Switch, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Button } from "@/components/Button";
import { CircleButton } from "@/components/CircleButton";
import { DateField } from "@/components/DateField";
import { SegmentedToggle } from "@/components/SegmentedToggle";
import { Stepper } from "@/components/Stepper";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import { TimeField } from "@/components/TimeField";
import type { Day } from "@/domain/dates";
import { daysOff, presetRange, resumeDay } from "@/domain/holidays";
import type { Holiday, HolidayPreset } from "@/domain/holidays";
import { LIMITS } from "@/domain/limits";
import type { Settings, ThemePreference } from "@/domain/settings";
import type { TimeOfDay } from "@/domain/time";
import { formatDay } from "@/features/activities/formatDay";
import { copy } from "@/lib/copy/en";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { presetOf } from "./holiday";

type Props = {
  settings: Settings;
  /** The holiday under way or coming up, with its id, or null. */
  holiday: (Holiday & { id: number }) | null;
  today: Day;
  /** False when notifications are turned off for the app. */
  notificationsAllowed: boolean;
  busy: boolean;
  version: string;
  onBack: () => void;
  onChange: (changes: Partial<Settings>) => void;
  /** Starts a holiday (no `id`) or changes the one shown. */
  onSetHoliday: (holiday: Holiday, id?: number) => void;
  onEndHoliday: (id: number) => void;
  onBackup: () => void;
  onRestore: () => void;
  /** Development builds only: fill an empty install with a year of data (BUILD_PLAN 9.3). */
  onSeedYear?: () => void;
};

/**
 * Settings (design 7). Snooze waits for M18, and "Good day starts at", Combo and Comeback for M10,
 * so they aren't shown until they do something. Name and appearance follow the design's style.
 */
export function SettingsView({
  settings,
  holiday,
  today,
  notificationsAllowed,
  busy,
  version,
  onBack,
  onChange,
  onSetHoliday,
  onEndHoliday,
  onBackup,
  onRestore,
  onSeedYear,
}: Props) {
  const { colors } = useTheme();
  const text = copy.settings;

  return (
    <KeyboardAwareScrollView
      bottomOffset={spacing.xl}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}>
        <CircleButton icon="chevron-left" accessibilityLabel={copy.common.back} onPress={onBack} />
        <Text variant="display" accessibilityRole="header">
          {copy.screens.settings}
        </Text>
      </View>

      {/* Reminder */}
      <View
        style={{
          padding: spacing.xl,
          borderRadius: radius.lg + 8,
          backgroundColor: colors.panel,
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: spacing.lg,
        }}
      >
        <View style={{ flexShrink: 1, gap: spacing.xs }}>
          <Text muted style={{ fontSize: 17 }}>
            {text.reminder.label}
          </Text>
          <Text variant="display" style={{ fontSize: 40, lineHeight: 48 }}>
            {copy.time.label(settings.checkInTime)}
          </Text>
          {holiday ? (
            <Text variant="bodyStrong">
              {text.reminder.paused(formatDay(holiday.startDay), formatDay(holiday.endDay))}
            </Text>
          ) : null}
        </View>
        <View style={{ gap: spacing.sm, alignItems: "flex-end" }}>
          <Text variant="bodyStrong">{text.reminder.change}</Text>
          <TimeField
            compact
            value={settings.checkInTime}
            label={text.reminder.label}
            onChange={(checkInTime: TimeOfDay) => onChange({ checkInTime })}
          />
        </View>
        {!notificationsAllowed ? (
          <Text variant="bodyStrong" color={colors.onDangerTint} style={{ width: "100%" }}>
            {text.reminder.noPermission}
          </Text>
        ) : null}
      </View>

      {/* Morning nudge */}
      <View
        style={{
          padding: spacing.xl,
          borderRadius: radius.lg + 8,
          backgroundColor: colors.surface,
          gap: spacing.lg,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text variant="bodyStrong" style={{ fontSize: 18 }}>
              {text.morning.label}
            </Text>
            <Text muted>{text.morning.help}</Text>
          </View>
          <Switch
            accessibilityLabel={text.morning.label}
            value={settings.morningEnabled}
            onValueChange={(morningEnabled) => onChange({ morningEnabled })}
            trackColor={{ true: colors.primary, false: colors.panel }}
            thumbColor={colors.surface}
          />
        </View>
        {settings.morningEnabled ? (
          <TimeField
            compact
            value={settings.morningTime}
            label={text.morning.label}
            onChange={(morningTime: TimeOfDay) => onChange({ morningTime })}
          />
        ) : null}
      </View>

      <HolidayCard
        holiday={holiday}
        today={today}
        busy={busy}
        onSetHoliday={onSetHoliday}
        onEndHoliday={onEndHoliday}
      />

      {/* Rules */}
      <View
        style={{
          padding: spacing.xl,
          borderRadius: radius.lg + 8,
          backgroundColor: colors.surface,
          gap: spacing.xl,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <Text variant="bodyStrong" style={{ flex: 1, fontSize: 18 }}>
            {text.questsPerNight}
          </Text>
          <Stepper
            display={String(settings.questsPerNight)}
            color={colors.text}
            onDecrease={() =>
              onChange({ questsPerNight: Math.max(1, settings.questsPerNight - 1) })
            }
            onIncrease={() =>
              onChange({
                questsPerNight: Math.min(LIMITS.questsPerNightMax, settings.questsPerNight + 1),
              })
            }
            decreaseLabel={text.fewerQuests}
            increaseLabel={text.moreQuests}
            accessibilityLabel={text.questsPerNight}
          />
        </View>
        <NameField name={settings.name} onSave={(name) => onChange({ name })} />
        <View style={{ gap: spacing.sm }}>
          <Text variant="label" muted>
            {text.appearance}
          </Text>
          <SegmentedToggle<ThemePreference>
            accessibilityLabel={text.appearance}
            options={[
              { value: "system", label: text.system },
              { value: "light", label: text.light },
              { value: "dark", label: text.dark },
            ]}
            value={settings.theme}
            onChange={(theme) => onChange({ theme })}
          />
        </View>
      </View>

      {/* Backup */}
      <View style={{ gap: spacing.md }}>
        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <Button
            label={text.backup}
            variant="light"
            disabled={busy}
            onPress={onBackup}
            style={{ flex: 1 }}
          />
          <Button
            label={text.restore}
            variant="light"
            disabled={busy}
            onPress={onRestore}
            style={{ flex: 1 }}
          />
        </View>
        <Text muted>{text.backupHelp}</Text>
      </View>

      {onSeedYear ? (
        <Button label={text.dev.seed} variant="outline" disabled={busy} onPress={onSeedYear} />
      ) : null}

      <Text muted style={{ textAlign: "center" }}>
        {text.version(version)}
      </Text>
    </KeyboardAwareScrollView>
  );
}

function NameField({ name, onSave }: { name: string; onSave: (name: string) => void }) {
  const [value, setValue] = useState(name);
  return (
    <TextField
      label={copy.settings.name}
      placeholder={copy.settings.namePlaceholder}
      value={value}
      onChangeText={setValue}
      maxLength={LIMITS.nameMax}
      autoCapitalize="words"
      onEndEditing={() => {
        if (value.trim() !== name) onSave(value.trim());
      }}
    />
  );
}

function HolidayCard({
  holiday,
  today,
  busy,
  onSetHoliday,
  onEndHoliday,
}: {
  holiday: (Holiday & { id: number }) | null;
  today: Day;
  busy: boolean;
  onSetHoliday: (holiday: Holiday, id?: number) => void;
  onEndHoliday: (id: number) => void;
}) {
  const { colors } = useTheme();
  const text = copy.settings.holiday;
  const [customOpen, setCustomOpen] = useState(false);
  const on = holiday !== null;
  const preset = holiday ? presetOf(holiday) : null;
  const showDates = holiday !== null && (customOpen || preset === "custom");

  const toggle = () => {
    if (holiday) onEndHoliday(holiday.id);
    else onSetHoliday(presetRange(today, "1w"));
  };
  const choose = (p: HolidayPreset) => {
    if (!holiday) return;
    setCustomOpen(false);
    onSetHoliday(presetRange(holiday.startDay, p), holiday.id);
  };

  return (
    <View
      style={{
        padding: spacing.xl,
        borderRadius: radius.lg + 8,
        borderWidth: 3,
        borderColor: on ? colors.warning : colors.border,
        backgroundColor: colors.surface,
        gap: spacing.lg,
      }}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: on, disabled: busy }}
        accessibilityLabel={text.title}
        disabled={busy}
        onPress={toggle}
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}
      >
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.warningTint,
          }}
        >
          <Feather name="sun" size={26} color={colors.onWarningTint} />
        </View>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text variant="heading">{text.title}</Text>
          <Text muted>{text.subtitle}</Text>
        </View>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: on ? colors.primary : colors.border,
            backgroundColor: on ? colors.primary : "transparent",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {on ? <Feather name="check" size={22} color={colors.onPrimary} /> : null}
        </View>
      </Pressable>

      {holiday ? (
        <>
          <View
            accessibilityRole="radiogroup"
            style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}
          >
            {(
              [
                ["3d", text.threeDays],
                ["1w", text.oneWeek],
                ["2w", text.twoWeeks],
              ] as const
            ).map(([p, label]) => (
              <Choice
                key={p}
                label={label}
                selected={!customOpen && preset === p}
                disabled={busy}
                onPress={() => choose(p)}
              />
            ))}
            <Choice
              label={text.custom}
              selected={customOpen || preset === "custom"}
              disabled={busy}
              onPress={() => setCustomOpen(true)}
            />
          </View>

          {showDates ? (
            <View style={{ flexDirection: "row", gap: spacing.md }}>
              <View style={{ flex: 1, gap: spacing.sm }}>
                <Text variant="label" muted>
                  {text.from}
                </Text>
                <DateField
                  value={holiday.startDay}
                  display={formatDay(holiday.startDay)}
                  label={text.from}
                  confirmLabel={copy.time.pickerConfirm}
                  cancelLabel={copy.time.pickerCancel}
                  onChange={(startDay) => onSetHoliday({ ...holiday, startDay }, holiday.id)}
                />
              </View>
              <View style={{ flex: 1, gap: spacing.sm }}>
                <Text variant="label" muted>
                  {text.until}
                </Text>
                <DateField
                  value={holiday.endDay}
                  display={formatDay(holiday.endDay)}
                  label={text.until}
                  confirmLabel={copy.time.pickerConfirm}
                  cancelLabel={copy.time.pickerCancel}
                  onChange={(endDay) => onSetHoliday({ ...holiday, endDay }, holiday.id)}
                />
              </View>
            </View>
          ) : null}

          <View
            style={{
              padding: spacing.lg,
              borderRadius: radius.md,
              backgroundColor: colors.warningTint,
            }}
          >
            <Text color={colors.onWarningTint} style={{ fontSize: 17, lineHeight: 24 }}>
              <Text variant="bodyStrong" color={colors.onWarningTint} style={{ fontSize: 17 }}>
                {text.summaryLead(daysOff(holiday))}
              </Text>
              {text.summary(formatDay(resumeDay(holiday)))}
            </Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

function Choice({
  label,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: 52,
        paddingHorizontal: spacing.xl,
        borderRadius: radius.pill,
        justifyContent: "center",
        borderWidth: 2,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primary : colors.surface,
      }}
    >
      <Text
        variant="bodyStrong"
        style={{ fontSize: 18 }}
        color={selected ? colors.onPrimary : colors.text}
      >
        {label}
      </Text>
    </Pressable>
  );
}
