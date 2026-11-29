import { Stack } from "expo-router";

// The check-in modal: activities → quests → summary (M5). Each step replaces the one before, so
// `router.back()` closes the whole modal.
export default function CheckInLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: "fade" }} />;
}
