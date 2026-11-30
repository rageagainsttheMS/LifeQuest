import { AndroidHaptics, performAndroidHapticsAsync } from "expo-haptics";
import { Platform } from "react-native";

/**
 * Small taps of feedback. Android's own haptics, which need no VIBRATE permission (Expo's docs
 * recommend them over the vibrator). Failing silently is fine: they're a nicety.
 */
function play(type: AndroidHaptics) {
  if (Platform.OS !== "android") return;
  performAndroidHapticsAsync(type).catch(() => {});
}

export const haptics = {
  tick: () => play(AndroidHaptics.Toggle_On),
  untick: () => play(AndroidHaptics.Toggle_Off),
  saved: () => play(AndroidHaptics.Confirm),
  levelUp: () => play(AndroidHaptics.Confirm),
};
