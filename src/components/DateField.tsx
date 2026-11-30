import Feather from "@expo/vector-icons/Feather";
import { DatePickerDialog, Host } from "@expo/ui/jetpack-compose";
import { useState } from "react";
import { Pressable, View } from "react-native";
import type { Day } from "@/domain/dates";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Text } from "./Text";

type Props = {
  value: Day | null;
  /** What the box shows, e.g. "4 Dec" or "No deadline". */
  display: string;
  onChange: (day: Day) => void;
  label: string;
  confirmLabel: string;
  cancelLabel: string;
};

/** Material's date picker always answers with UTC midnight of the chosen date. */
function dayFromPicker(date: Date): Day {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** A date box with a calendar icon (Settings design); tapping opens Android's date picker. */
export function DateField({ value, display, onChange, label, confirmLabel, cancelLabel }: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: display }}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          minHeight: 56,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: spacing.lg,
          borderRadius: radius.md,
          borderWidth: 2,
          borderColor: colors.border,
          backgroundColor: colors.field,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Text variant="bodyStrong" style={{ fontSize: 18 }} muted={!value}>
          {display}
        </Text>
        <Feather name="calendar" size={22} color={colors.text} />
      </Pressable>
      {open ? (
        <Host matchContents>
          <DatePickerDialog
            initialDate={value ? `${value}T00:00:00.000Z` : null}
            color={colors.primary}
            confirmButtonLabel={confirmLabel}
            dismissButtonLabel={cancelLabel}
            onDateSelected={(date) => {
              setOpen(false);
              onChange(dayFromPicker(date));
            }}
            onDismissRequest={() => setOpen(false)}
          />
        </Host>
      ) : null}
    </View>
  );
}
