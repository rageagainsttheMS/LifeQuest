import Feather from "@expo/vector-icons/Feather";
import { Host, TimePickerDialog } from "@expo/ui/jetpack-compose";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { dateAtTime, timeFromDate } from "@/domain/time";
import type { TimeOfDay } from "@/domain/time";
import { copy } from "@/lib/copy/en";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Text } from "./Text";

type Props = {
  value: TimeOfDay;
  onChange: (time: TimeOfDay) => void;
  label: string;
  /** The small white box in the Settings reminder card. */
  compact?: boolean;
};

/**
 * The time box from the Settings design ("09:00 PM" with a clock). Tapping it opens Android's
 * Material time picker (Expo UI's `TimePickerDialog`).
 */
export function TimeField({ value, onChange, label, compact }: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: copy.time.label(value) }}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          minHeight: compact ? 52 : 64,
          gap: spacing.md,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: compact ? spacing.lg : spacing.xl,
          borderRadius: radius.md,
          borderWidth: 2,
          borderColor: colors.border,
          backgroundColor: compact ? colors.surface : colors.field,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Text
          variant={compact ? "bodyStrong" : "title"}
          style={compact ? { fontSize: 18 } : undefined}
        >
          {copy.time.label(value)}
        </Text>
        <Feather name="clock" size={24} color={colors.text} />
      </Pressable>
      {open ? (
        <Host matchContents>
          <TimePickerDialog
            initialDate={dateAtTime(new Date(), value).toISOString()}
            color={colors.primary}
            confirmButtonLabel={copy.time.pickerConfirm}
            dismissButtonLabel={copy.time.pickerCancel}
            onDateSelected={(date) => {
              setOpen(false);
              onChange(timeFromDate(date));
            }}
            onDismissRequest={() => setOpen(false)}
          />
        </Host>
      ) : null}
    </View>
  );
}
