import { View } from "react-native";
import type { ViewProps } from "react-native";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";

type Props = ViewProps & {
  /** Background; the white surface by default. */
  tone?: "surface" | "primary" | "danger" | "warning" | "panel";
};

/** The rounded card used throughout the designs. */
export function Card({ tone = "surface", style, ...rest }: Props) {
  const { colors } = useTheme();
  const backgroundColor = {
    surface: colors.surface,
    primary: colors.primary,
    danger: colors.dangerTint,
    warning: colors.warningTint,
    panel: colors.panel,
  }[tone];
  return (
    <View
      {...rest}
      style={[{ backgroundColor, borderRadius: radius.lg, padding: spacing.xl }, style]}
    />
  );
}
