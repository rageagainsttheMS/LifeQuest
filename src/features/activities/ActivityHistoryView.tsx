import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { CircleButton } from "@/components/CircleButton";
import { ProgressBar } from "@/components/ProgressBar";
import { Text } from "@/components/Text";
import type { Activity, ActivityHistory } from "@/db/repos/activities";
import type { Day } from "@/domain/dates";
import { historyStats, yesRates } from "@/domain/history";
import { LIMITS } from "@/domain/limits";
import { copy } from "@/lib/copy/en";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { formatDay } from "./formatDay";

type Props = {
  activity: Activity | null | undefined;
  categoryName: string | null;
  history: ActivityHistory | undefined;
  today: Day;
  failed: boolean;
  onRetry: () => void;
  onBack: () => void;
  onEdit: () => void;
};

/** An activity's history (design 4): counts, follow-up yes-rates and every logged day. */
export function ActivityHistoryView({
  activity,
  categoryName,
  history,
  today,
  failed,
  onRetry,
  onBack,
  onEdit,
}: Props) {
  const { colors } = useTheme();
  const text = copy.activities.history;

  if (failed || activity === null) {
    return (
      <View style={{ flex: 1, padding: spacing.xl, gap: spacing.xl }}>
        <CircleButton icon="chevron-left" accessibilityLabel={copy.common.back} onPress={onBack} />
        <Text muted>{copy.common.loadFailed}</Text>
        {failed ? <Button label={copy.common.retry} variant="outline" onPress={onRetry} /> : null}
      </View>
    );
  }

  if (!activity || !history) {
    return (
      <View style={{ flex: 1, padding: spacing.xl, gap: spacing.xl }}>
        <CircleButton icon="chevron-left" accessibilityLabel={copy.common.back} onPress={onBack} />
        <ActivityIndicator accessibilityLabel={copy.common.loading} color={colors.primary} />
      </View>
    );
  }

  const stats = historyStats(history.entries, today);
  const answers = yesRates(history.entries, activity.questions, LIMITS.historyWindow);
  const questionText = new Map(history.allQuestions.map((q) => [q.id, q.text]));
  const accent = activity.points > 0 ? colors.onPrimaryTint : colors.onDangerTint;

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}>
        <CircleButton icon="chevron-left" accessibilityLabel={copy.common.back} onPress={onBack} />
        <View style={{ flex: 1 }}>
          <Text variant="title" accessibilityRole="header" numberOfLines={2}>
            {activity.name}
          </Text>
          <Text muted>{text.subtitle(categoryName, activity.points)}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onEdit}
          style={({ pressed }) => ({
            minHeight: 52,
            paddingHorizontal: spacing.xl,
            borderRadius: radius.pill,
            justifyContent: "center",
            backgroundColor: colors.surface,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text variant="bodyStrong" color={colors.onPrimaryTint} style={{ fontSize: 18 }}>
            {text.edit}
          </Text>
        </Pressable>
      </View>

      {activity.archived ? <Text muted>{text.archivedNote}</Text> : null}

      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <Tile value={text.timesThisMonth(stats.thisMonth)} label={text.thisMonth} color={accent} />
        <Tile
          value={stats.xpEarned < 0 ? copy.common.points(stats.xpEarned) : String(stats.xpEarned)}
          label={text.xpEarned}
          color={accent}
        />
      </View>

      {answers.window > 0 && answers.rates.length > 0 ? (
        <Card style={{ gap: spacing.lg }}>
          <Text variant="overline" muted>
            {text.answersTitle(answers.window)}
          </Text>
          {answers.rates.map((rate) => (
            <View key={rate.questionId} style={{ gap: spacing.sm }}>
              <View
                style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.md }}
              >
                <Text variant="bodyStrong" style={{ flex: 1 }}>
                  {rate.text}
                </Text>
                <Text variant="bodyStrong" color={colors.onPrimaryTint}>
                  {text.yesOf(rate.yes, rate.answered)}
                </Text>
              </View>
              <ProgressBar progress={rate.answered ? rate.yes / rate.answered : 0} />
            </View>
          ))}
        </Card>
      ) : null}

      <View style={{ gap: spacing.md }}>
        <Text variant="overline" muted accessibilityRole="header">
          {text.title}
        </Text>
        {history.entries.length === 0 ? (
          <Text muted>{text.empty}</Text>
        ) : (
          <View style={{ borderRadius: radius.lg, backgroundColor: colors.surface }}>
            {history.entries.map((entry, index) => (
              <View
                key={entry.day}
                style={{
                  padding: spacing.xl,
                  gap: spacing.md,
                  borderTopWidth: index === 0 ? 0 : 2,
                  borderTopColor: colors.background,
                }}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text variant="bodyStrong" style={{ fontSize: 18 }}>
                    {formatDay(entry.day)}
                  </Text>
                  <Text variant="bodyStrong" style={{ fontSize: 18 }} color={accent}>
                    {copy.common.points(entry.points)}
                  </Text>
                </View>
                {entry.answers.some((a) => a.answer !== null) ? (
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
                    {entry.answers.flatMap((a) =>
                      a.answer === null
                        ? []
                        : [
                            <Chip
                              key={a.questionId}
                              size="sm"
                              tone={a.answer ? "positive" : "muted"}
                              label={text.answer(questionText.get(a.questionId) ?? "", a.answer)}
                            />,
                          ],
                    )}
                  </View>
                ) : null}
                {entry.answers.flatMap((a) =>
                  a.note === undefined
                    ? []
                    : [
                        <View
                          key={`note${a.questionId}`}
                          accessible
                          accessibilityLabel={text.note(
                            questionText.get(a.questionId) ?? "",
                            a.note,
                          )}
                          style={{ gap: 2 }}
                        >
                          <Text variant="caption" muted>
                            {questionText.get(a.questionId) ?? ""}
                          </Text>
                          <Text style={{ fontSize: 17 }}>{a.note}</Text>
                        </View>,
                      ],
                )}
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function Tile({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <Card style={{ flex: 1, gap: spacing.xs, padding: spacing.lg }}>
      <Text variant="title" color={color}>
        {value}
      </Text>
      <Text muted>{label}</Text>
    </Card>
  );
}
