import Feather from "@expo/vector-icons/Feather";
import { Pressable, View } from "react-native";
import { spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Text } from "./Text";

type Props = {
  /** What to show between the buttons, e.g. "+30". */
  display: string;
  color: string;
  onDecrease: () => void;
  onIncrease: () => void;
  decreaseLabel: string;
  increaseLabel: string;
  /** Read out for the adjustable control, e.g. "30 points". */
  accessibilityLabel: string;
};

/** − value +, with round outlined buttons, as next to the Nourishing / Draining toggle. */
export function Stepper({
  display,
  color,
  onDecrease,
  onIncrease,
  decreaseLabel,
  increaseLabel,
  accessibilityLabel,
}: Props) {
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: display }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) =>
        e.nativeEvent.actionName === "increment" ? onIncrease() : onDecrease()
      }
      style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}
    >
      <RoundButton icon="minus" label={decreaseLabel} onPress={onDecrease} />
      <Text variant="title" color={color} style={{ minWidth: 72, textAlign: "center" }}>
        {display}
      </Text>
      <RoundButton icon="plus" label={increaseLabel} onPress={onIncrease} />
    </View>
  );
}

function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: "minus" | "plus";
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 52,
        height: 52,
        borderRadius: 26,
        borderWidth: 2,
        borderColor: colors.border,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Feather name={icon} size={22} color={colors.text} />
    </Pressable>
  );
}
