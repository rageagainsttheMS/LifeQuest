import Svg, { Path } from "react-native-svg";
import { useTheme } from "@/lib/theme/ThemeProvider";

/** The sprout in the middle of Home's level ring, drawn to match the design and the app icon. */
export function Sprout({ size = 48 }: { size?: number }) {
  const { colors, ratings } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden>
      {/* Stem */}
      <Path
        d="M24 44 V22"
        stroke={colors.primary}
        strokeWidth={3}
        strokeLinecap="round"
        fill="none"
      />
      {/* Left leaf, pale */}
      <Path d="M24 24 C14 24 8 18 7 10 C16 10 22 15 24 24 Z" fill={ratings.good} />
      {/* Right leaf */}
      <Path d="M24 22 C26 11 33 6 41 6 C41 15 35 22 24 22 Z" fill={colors.primary} />
    </Svg>
  );
}
