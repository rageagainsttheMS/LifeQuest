import { Redirect, router } from "expo-router";
import { Screen } from "@/components/Screen";
import { checkInStreak } from "@/domain/streaks";
import { useCheckIn } from "@/features/check-in/CheckInProvider";
import { SummaryView } from "@/features/check-in/SummaryView";
import { useCheckInDays, useHolidays } from "@/features/check-in/useCheckInData";

export default function CheckInSummary() {
  const { day, result } = useCheckIn();
  const days = useCheckInDays();
  const holidays = useHolidays();

  // Only reachable by saving; a deep link straight here goes back to the start.
  if (!result) return <Redirect href="/check-in" />;

  const streak =
    days.data && holidays.data ? checkInStreak(days.data, holidays.data, day).current : undefined;

  return (
    <Screen>
      <SummaryView result={result} streak={streak} onDone={() => router.back()} />
    </Screen>
  );
}
