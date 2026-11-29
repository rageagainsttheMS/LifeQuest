import Feather from "@expo/vector-icons/Feather";
import { Pressable } from "react-native";
import type { ComponentProps } from "react";
import { useTheme } from "@/lib/theme/ThemeProvider";

type Props = {
  icon: ComponentProps<typeof Feather>["name"];
  onPress: () => void;
  accessibilityLabel: string;
  /** `primary` is the green + on Activities; `surface` the white header buttons. */
  tone?: "surface" | "primary";
};

/** A round icon button: back, Stats and Settings on Home, + on Activities. */
export function CircleButton({ icon, onPress, accessibilityLabel, tone = "surface" }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 52,
        height: 52,
        borderRadius: 26,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: tone === "primary" ? colors.primary : colors.surface,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Feather name={icon} size={24} color={tone === "primary" ? colors.onPrimary : colors.text} />
    </Pressable>
  );
}
