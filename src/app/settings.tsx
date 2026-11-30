import Constants from "expo-constants";
import { getPermissionsAsync } from "expo-notifications";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { LoadFailed, Loading } from "@/components/LoadState";
import { Screen } from "@/components/Screen";
import { BackupError, summarizeBackup } from "@/db/backup";
import { HolidayError } from "@/db/repos/holidays";
import { useHolidays } from "@/features/check-in/useCheckInData";
import { settingsHoliday } from "@/features/settings/holiday";
import { SettingsView } from "@/features/settings/SettingsView";
import {
  useBackup,
  useHolidayActions,
  useRestore,
  useSeedYear,
} from "@/features/settings/useSettingsActions";
import { useSaveSettings, useSettings } from "@/features/settings/useSettings";
import { formatDay } from "@/features/activities/formatDay";
import { copy } from "@/lib/copy/en";
import { useToday } from "@/lib/useToday";

export default function SettingsScreen() {
  const { today } = useToday();
  const settings = useSettings();
  const save = useSaveSettings();
  const holidays = useHolidays();
  const holidayActions = useHolidayActions();
  const backup = useBackup();
  const { pick, restore } = useRestore();
  const seed = useSeedYear();
  const [notificationsAllowed, setNotificationsAllowed] = useState(true);
  const text = copy.settings;

  useEffect(() => {
    getPermissionsAsync()
      .then((p) => setNotificationsAllowed(p.granted))
      .catch(() => {});
  }, []);

  if (settings.isError || holidays.isError) {
    return (
      <Screen>
        <LoadFailed
          onRetry={() => {
            void settings.refetch();
            void holidays.refetch();
          }}
          onClose={() => router.back()}
        />
      </Screen>
    );
  }
  if (!settings.data || !holidays.data) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }

  const failed = (error: unknown) =>
    Alert.alert(
      error instanceof HolidayError ? text.holiday.problems[error.code] : text.saveFailed,
    );

  const startRestore = async () => {
    try {
      const chosen = await pick();
      if (!chosen) return;
      const s = summarizeBackup(chosen);
      Alert.alert(
        text.restoreTitle,
        text.restoreBody(
          s.checkIns,
          s.activities,
          s.quests,
          s.lastCheckIn && formatDay(s.lastCheckIn),
        ),
        [
          { text: copy.common.cancel, style: "cancel" },
          {
            text: text.restoreConfirm,
            style: "destructive",
            onPress: () =>
              restore.mutate(chosen, {
                onSuccess: () => Alert.alert(text.restored),
                onError: (e) =>
                  Alert.alert(text.restoreProblems[e instanceof BackupError ? e.code : "corrupt"]),
              }),
          },
        ],
      );
    } catch (error) {
      Alert.alert(text.restoreProblems[error instanceof BackupError ? error.code : "unreadable"]);
    }
  };

  return (
    <Screen>
      <SettingsView
        settings={settings.data}
        holiday={settingsHoliday(holidays.data, today)}
        today={today}
        notificationsAllowed={notificationsAllowed}
        busy={
          save.isPending ||
          holidayActions.save.isPending ||
          holidayActions.end.isPending ||
          backup.isPending ||
          restore.isPending ||
          seed.isPending
        }
        version={Constants.expoConfig?.version ?? ""}
        onBack={() => router.back()}
        onChange={(changes) => save.mutate(changes, { onError: failed })}
        onSetHoliday={(holiday, id) =>
          holidayActions.save.mutate({ holiday, id }, { onError: failed })
        }
        onEndHoliday={(id) => holidayActions.end.mutate(id, { onError: failed })}
        onBackup={() => backup.mutate(undefined, { onError: () => Alert.alert(text.backupFailed) })}
        onRestore={() => void startRestore()}
        onSeedYear={
          __DEV__
            ? () =>
                Alert.alert(text.dev.seedTitle, text.dev.seedBody, [
                  { text: copy.common.cancel, style: "cancel" },
                  {
                    text: text.dev.seedConfirm,
                    onPress: () =>
                      seed.mutate(undefined, {
                        onSuccess: () => Alert.alert(text.dev.seeded),
                        onError: () => Alert.alert(text.dev.seedFailed),
                      }),
                  },
                ])
            : undefined
        }
      />
    </Screen>
  );
}
