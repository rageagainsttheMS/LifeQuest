import {
  cancelAllScheduledNotificationsAsync,
  getPermissionsAsync,
  scheduleNotificationAsync,
  SchedulableTriggerInputTypes,
  setNotificationHandler,
} from "expo-notifications";
import { copy } from "@/lib/copy/en";
import { CHECK_IN_CHANNEL, MORNING_CHANNEL, ensureChannel } from "./permissions";

/** Where tapping the evening reminder goes. */
export const REMINDER_URL = "/check-in";
/** Where tapping the morning nudge goes: Home, with its suggestions and waiting quests. */
export const MORNING_URL = "/home";

/**
 * Show the reminder even while the app is open. `shouldPlaySound: false` would also hide the
 * banner on Android (expo-notifications docs), so it stays on.
 */
export function setUpNotificationHandler(): void {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Replaces every scheduled notification: an evening reminder at each of `times` (see
 * `reminderTimes`) and a morning nudge at each of `mornings` (see `morningTimes`). Without
 * permission it just clears them: nothing would show anyway.
 */
export async function syncReminders(times: Date[], mornings: Date[] = []): Promise<void> {
  await cancelAllScheduledNotificationsAsync();
  const permission = await getPermissionsAsync();
  if (!permission.granted) return;
  await ensureChannel();
  for (const date of times) {
    await scheduleNotificationAsync({
      content: {
        title: copy.notifications.reminderTitle,
        body: copy.notifications.reminderBody,
        data: { url: REMINDER_URL },
      },
      trigger: { type: SchedulableTriggerInputTypes.DATE, date, channelId: CHECK_IN_CHANNEL },
    });
  }
  for (const date of mornings) {
    await scheduleNotificationAsync({
      content: {
        title: copy.notifications.morningTitle,
        body: copy.notifications.morningBody,
        data: { url: MORNING_URL },
      },
      trigger: { type: SchedulableTriggerInputTypes.DATE, date, channelId: MORNING_CHANNEL },
    });
  }
}
