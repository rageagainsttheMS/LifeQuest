import { View } from "react-native";
import { radius } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";

type Props = {
  /** 0 to 1. */
  progress: number;
  color?: string;
  trackColor?: string;
  height?: number;
};

/** A rounded bar: follow-up yes-rates in activity history. */
export function ProgressBar({ progress, color, trackColor, height = 14 }: Props) {
  const { colors } = useTheme();
  const clamped = Math.min(1, Math.max(0, progress));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{
        height,
        borderRadius: radius.pill,
        backgroundColor: trackColor ?? colors.track,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          width: `${clamped * 100}%`,
          height: "100%",
          borderRadius: radius.pill,
          backgroundColor: color ?? colors.primary,
        }}
      />
    </View>
  );
}
