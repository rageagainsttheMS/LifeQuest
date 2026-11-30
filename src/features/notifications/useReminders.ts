import {
  addNotificationResponseReceivedListener,
  clearLastNotificationResponseAsync,
  getLastNotificationResponseAsync,
} from "expo-notifications";
import type { NotificationResponse } from "expo-notifications";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { toDay } from "@/domain/dates";
import { reminderTimes } from "@/domain/reminders";
import { useHolidays, useSavedCheckIn } from "@/features/check-in/useCheckInData";
import { useSettings } from "@/features/settings/useSettings";
import { REMINDER_URL, syncReminders } from "./reminders";

/**
 * Keeps the scheduled reminders in step with the check-in time, holidays and today's check-in.
 * Re-checks when the app comes back to the front, so a new day gets its schedule.
 */
export function useReminderSync(enabled: boolean): void {
  const [today, setToday] = useState(() => toDay(new Date()));
  const settings = useSettings();
  const holidays = useHolidays();
  const saved = useSavedCheckIn(today);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setToday(toDay(new Date()));
    });
    return () => sub.remove();
  }, []);

  const time = settings.data?.checkInTime;
  const checkedIn = saved.data !== undefined ? saved.data !== null : undefined;
  const holidayData = holidays.data;

  useEffect(() => {
    if (!enabled || !time || !holidayData || checkedIn === undefined) return;
    syncReminders(reminderTimes(new Date(), time, holidayData, checkedIn)).catch(() => {
      // A failed schedule leaves the old one; the next change or app open tries again.
    });
  }, [enabled, time, holidayData, checkedIn, today]);
}

function urlOf(response: NotificationResponse | null): string | null {
  const url = response?.notification.request.content.data?.url;
  return typeof url === "string" ? url : null;
}

/**
 * Opens the check-in when you tap the reminder, whether the app was running or closed
 * (expo-notifications docs' Expo Router pattern).
 */
export function useReminderTaps(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    getLastNotificationResponseAsync()
      .then((response) => {
        if (active && urlOf(response) === REMINDER_URL) {
          router.push(REMINDER_URL);
          void clearLastNotificationResponseAsync();
        }
      })
      .catch(() => {});
    const sub = addNotificationResponseReceivedListener((response) => {
      if (urlOf(response) === REMINDER_URL) {
        router.push(REMINDER_URL);
        void clearLastNotificationResponseAsync();
      }
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, [enabled]);
}
