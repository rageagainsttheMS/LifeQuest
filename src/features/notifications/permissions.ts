import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { copy } from "@/lib/copy/en";

/** The evening check-in reminder. */
export const CHECK_IN_CHANNEL = "check-in";
/** The morning nudge, on its own channel so Android can silence it separately. */
export const MORNING_CHANNEL = "morning";

/**
 * Creates the notification channels. On Android 13+ the permission prompt doesn't appear until a
 * channel exists, so this runs before asking.
 */
export async function ensureChannel(): Promise<void> {
  await Notifications.setNotificationChannelAsync(CHECK_IN_CHANNEL, {
    name: copy.notifications.channelName,
    description: copy.notifications.channelDescription,
    importance: AndroidImportance.HIGH,
  });
  await Notifications.setNotificationChannelAsync(MORNING_CHANNEL, {
    name: copy.notifications.morningChannelName,
    description: copy.notifications.morningChannelDescription,
    importance: AndroidImportance.DEFAULT,
  });
}

/** Asks to send notifications (once; Android won't ask again after a no). True if allowed. */
export async function requestNotificationPermission(): Promise<boolean> {
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) return current.granted;
  const answer = await Notifications.requestPermissionsAsync();
  return answer.granted;
}
