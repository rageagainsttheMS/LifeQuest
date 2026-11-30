import { router } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { toDay } from "@/domain/dates";
import { LIMITS } from "@/domain/limits";
import { checkInStreak } from "@/domain/streaks";
import { suggestActivities } from "@/domain/suggestions";
import { useActivities } from "@/features/activities/useActivities";
import {
  useCheckInDays,
  useHolidays,
  useOpenQuests,
  useSavedCheckIn,
  useTotalXp,
} from "@/features/check-in/useCheckInData";
import { holidayToday, waitingQuests } from "@/features/home/format";
import { HomeView } from "@/features/home/HomeView";
import { useLastLogged, useXpOnDay } from "@/features/home/useHome";
import { useSettings } from "@/features/settings/useSettings";
import { copy } from "@/lib/copy/en";
import { spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";

export default function HomeScreen() {
  const now = new Date();
  const today = toDay(now);
  const { colors } = useTheme();
  const settings = useSettings();
  const total = useTotalXp();
  const days = useCheckInDays();
  const holidays = useHolidays();
  const saved = useSavedCheckIn(today);
  const xpToday = useXpOnDay(today);
  const activities = useActivities();
  const lastLogged = useLastLogged();
  const quests = useOpenQuests();

  const all = [settings, total, days, holidays, saved, xpToday, activities, lastLogged, quests];

  if (all.some((q) => q.isError)) {
    return (
      <Screen noBottomInset>
        <View style={{ flex: 1, justifyContent: "center", padding: spacing.xl, gap: spacing.lg }}>
          <Text muted>{copy.home.loadFailed}</Text>
          <Button
            label={copy.common.retry}
            variant="outline"
            onPress={() => all.forEach((q) => void q.refetch())}
          />
        </View>
      </Screen>
    );
  }

  if (
    !settings.data ||
    total.data === undefined ||
    !days.data ||
    !holidays.data ||
    saved.data === undefined ||
    xpToday.data === undefined ||
    !activities.data ||
    !lastLogged.data ||
    !quests.data
  ) {
    return (
      <Screen noBottomInset>
        <ActivityIndicator
          accessibilityLabel={copy.common.loading}
          color={colors.primary}
          style={{ marginTop: spacing.xxl }}
        />
      </Screen>
    );
  }

  const byId = new Map(activities.data.map((a) => [a.id, a]));
  const suggestions = suggestActivities(
    activities.data,
    lastLogged.data,
    today,
    LIMITS.homeSuggestions,
  ).flatMap((s) => {
    const activity = byId.get(s.activityId);
    return activity ? [{ activity, daysAgo: s.daysAgo }] : [];
  });

  return (
    <Screen noBottomInset>
      <HomeView
        now={now}
        name={settings.data.name}
        totalXp={total.data}
        streak={checkInStreak(days.data, holidays.data, today).current}
        checkedIn={saved.data ? { kind: saved.data.kind, xp: xpToday.data } : null}
        holiday={holidayToday(holidays.data, today)}
        suggestions={suggestions}
        quests={waitingQuests(quests.data, LIMITS.homeQuests)}
        onStartCheckIn={() => router.push("/check-in")}
        onCheckInWith={(id) => router.push({ pathname: "/check-in", params: { tick: String(id) } })}
        onOpenSettings={() => router.push("/settings")}
        onSeeAllQuests={() => router.navigate("/quests")}
      />
    </Screen>
  );
}
