import { Stack } from "expo-router";
import { CheckInProvider } from "@/features/check-in/CheckInProvider";

// The check-in modal: activities → quests → summary. Each step replaces the one before, so the
// stack holds one screen and `router.back()` closes the whole modal.
export default function CheckInLayout() {
  return (
    <CheckInProvider>
      <Stack screenOptions={{ headerShown: false, animation: "fade", gestureEnabled: false }} />
    </CheckInProvider>
  );
}
