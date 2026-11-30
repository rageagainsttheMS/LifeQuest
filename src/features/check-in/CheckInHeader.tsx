import { Pressable, View } from "react-native";
import { Text } from "@/components/Text";
import { copy } from "@/lib/copy/en";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";

type Props = {
  /** 1 for activities, 2 for quests. */
  step: 1 | 2;
  /** How many steps this check-in has: 2 with quests to ask, else 1. */
  steps: number;
  xp: number;
  /** "Close" on the first step, "Back" on the second. */
  leftLabel: string;
  onLeft: () => void;
};

/** Close · progress dashes · live XP, as across the top of the check-in design. */
export function CheckInHeader({ step, steps, xp, leftLabel, onLeft }: Props) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.lg,
        minHeight: 56,
      }}
    >
      <Pressable
        accessibilityRole="button"
        onPress={onLeft}
        hitSlop={12}
        style={{ minWidth: 80, minHeight: 44, justifyContent: "center" }}
      >
        <Text variant="bodyStrong" muted style={{ fontSize: 18 }}>
          {leftLabel}
        </Text>
      </Pressable>
      <View
        accessible
        accessibilityLabel={copy.checkIn.progress(step, steps)}
        style={{ flexDirection: "row", gap: spacing.sm }}
      >
        {Array.from({ length: steps }, (_, i) => (
          <View
            key={i}
            style={{
              width: 28,
              height: 8,
              borderRadius: radius.pill,
              backgroundColor: i < step ? colors.primary : colors.panel,
            }}
          />
        ))}
      </View>
      <Text
        variant="bodyStrong"
        color={xp < 0 ? colors.onDangerTint : colors.onPrimaryTint}
        style={{ minWidth: 80, textAlign: "right", fontSize: 18 }}
      >
        {copy.checkIn.tally(xp)}
      </Text>
    </View>
  );
}
