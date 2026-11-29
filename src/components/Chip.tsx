import { View } from "react-native";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Text } from "./Text";

type Props = {
  label: string;
  /** `plain` white ("12-day streak"), `positive` pale green ("Today: Good", "5 km+: Yes"). */
  tone?: "plain" | "positive" | "muted";
  size?: "md" | "sm";
};

/** A rounded label, as on Home and in activity history. */
export function Chip({ label, tone = "plain", size = "md" }: Props) {
  const { colors } = useTheme();
  const bg = { plain: colors.surface, positive: colors.primaryTint, muted: colors.background }[
    tone
  ];
  const fg =
    tone === "positive" ? colors.onPrimaryTint : tone === "muted" ? colors.textMuted : colors.text;
  return (
    <View
      style={{
        alignSelf: "flex-start",
        backgroundColor: bg,
        borderRadius: radius.pill,
        paddingHorizontal: size === "md" ? spacing.lg : spacing.md,
        paddingVertical: size === "md" ? spacing.md : spacing.xs,
      }}
    >
      <Text variant={size === "md" ? "bodyStrong" : "label"} color={fg}>
        {label}
      </Text>
    </View>
  );
}
