import { ActivityIndicator, Pressable } from "react-native";
import type { PressableProps } from "react-native";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Text } from "./Text";

type Props = Omit<PressableProps, "children"> & {
  label: string;
  /**
   * `primary` green ("Save"), `dark` near-black ("Did that step"), `light` white on a coloured card
   * ("Start check-in"), `outline` bordered ("Split").
   */
  variant?: "primary" | "dark" | "light" | "outline";
  /** Shows a spinner and ignores presses, e.g. while saving. */
  busy?: boolean;
};

export function Button({ label, variant = "primary", busy, disabled, style, ...rest }: Props) {
  const { colors } = useTheme();
  const inactive = disabled || busy;
  const background = {
    primary: colors.primary,
    dark: colors.dark,
    light: colors.surface,
    outline: "transparent",
  }[variant];
  const foreground = {
    primary: colors.onPrimary,
    dark: colors.onDark,
    light: colors.text,
    outline: colors.text,
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      disabled={inactive}
      {...rest}
      style={(state) => [
        {
          minHeight: 56,
          paddingHorizontal: spacing.xl,
          borderRadius: radius.pill,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: background,
          borderWidth: variant === "outline" ? 2 : 0,
          borderColor: colors.border,
          opacity: disabled ? 0.5 : state.pressed ? 0.85 : 1,
        },
        typeof style === "function" ? style(state) : style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <Text variant="bodyStrong" color={foreground} style={{ fontSize: 18 }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
