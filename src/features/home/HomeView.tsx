import Feather from "@expo/vector-icons/Feather";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { CircleButton } from "@/components/CircleButton";
import { ProgressRing } from "@/components/ProgressRing";
import { Sprout } from "@/components/Sprout";
import { Text } from "@/components/Text";
import type { Activity } from "@/db/repos/activities";
import type { QuestSummary } from "@/db/repos/quests";
import { partOfDay, toDay } from "@/domain/dates";
import type { Holiday } from "@/domain/holidays";
import { resumeDay } from "@/domain/holidays";
import { levelFor, titleFor } from "@/domain/levels";
import { completeReward } from "@/domain/quests";
import { iconOrDefault } from "@/features/activities/icons";
import { formatDay } from "@/features/activities/formatDay";
import { questDetail } from "@/features/quests/format";
import { copy } from "@/lib/copy/en";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { isBigOne, longDate } from "./format";

export type HomeSuggestion = { activity: Activity; daysAgo: number | null };

type Props = {
  now: Date;
  name: string;
  totalXp: number;
  streak: number;
  /** Today's saved check-in, or null before you've checked in. */
  checkedIn: { kind: "activities" | "nothing_notable"; xp: number } | null;
  /** The holiday covering today, if any. */
  holiday: Holiday | null;
  suggestions: HomeSuggestion[];
  quests: QuestSummary[];
  onStartCheckIn: () => void;
  onCheckInWith: (activityId: number) => void;
  onOpenSettings: () => void;
  onSeeAllQuests: () => void;
};

/** Room under the content for the floating tab bar. */
const TAB_BAR_SPACE = 120;

/** Home (design 1): your character at a glance, today's check-in and what's waiting. */
export function HomeView({
  now,
  name,
  totalXp,
  streak,
  checkedIn,
  holiday,
  suggestions,
  quests,
  onStartCheckIn,
  onCheckInWith,
  onOpenSettings,
  onSeeAllQuests,
}: Props) {
  const { colors } = useTheme();
  const text = copy.home;
  const today = toDay(now);
  const level = levelFor(totalXp);

  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.xl, paddingBottom: TAB_BAR_SPACE, gap: spacing.xl }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.md }}>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text muted style={{ fontSize: 18 }}>
            {longDate(now)}
          </Text>
          <Text
            variant="display"
            accessibilityRole="header"
            style={{ fontSize: 34, lineHeight: 42 }}
          >
            {text.greeting(partOfDay(now), name)}
          </Text>
        </View>
        {/* Stats ("Looking back") joins here in M14. */}
        <CircleButton
          icon="settings"
          accessibilityLabel={copy.a11y.openSettings}
          onPress={onOpenSettings}
        />
      </View>

      <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.xl }}>
        <ProgressRing
          progress={level.progress}
          size={132}
          strokeWidth={14}
          accessibilityLabel={text.levelA11y(level.level, level.into, level.needed)}
        >
          <Sprout size={52} />
        </ProgressRing>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text variant="overline" muted>
            {text.level(level.level)}
          </Text>
          <Text variant="title" style={{ fontSize: 30, lineHeight: 36 }}>
            {copy.titles[titleFor(level.level)]}
          </Text>
          <Text muted style={{ fontSize: 17 }}>
            {text.progress(level.into, level.needed, level.toGo)}
          </Text>
        </View>
      </Card>

      {streak > 0 ? <Chip label={text.streak(streak)} /> : null}

      {holiday ? (
        <Card tone="warning" style={{ gap: spacing.md }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <Feather name="sun" size={26} color={colors.onWarningTint} />
            <Text variant="heading" color={colors.onWarningTint}>
              {text.holiday.title}
            </Text>
          </View>
          <Text color={colors.onWarningTint} style={{ fontSize: 18 }}>
            {text.holiday.body(formatDay(resumeDay(holiday)))}
          </Text>
        </Card>
      ) : checkedIn ? (
        <Card tone="primary" style={{ gap: spacing.md }}>
          <Text variant="title" color={colors.onPrimary}>
            {text.done.title}
          </Text>
          <Text color={colors.onPrimary} style={{ fontSize: 18 }}>
            {checkedIn.xp === 0 ? text.done.noXp : text.done.body(copy.checkIn.tally(checkedIn.xp))}
          </Text>
          <Button
            label={text.done.edit}
            variant="light"
            onPress={onStartCheckIn}
            style={{ alignSelf: "flex-start", marginTop: spacing.sm }}
          />
        </Card>
      ) : (
        <Card tone="primary" style={{ gap: spacing.md }}>
          <Text variant="title" color={colors.onPrimary}>
            {text.checkIn.title}
          </Text>
          <Text color={colors.onPrimary} style={{ fontSize: 18 }}>
            {text.checkIn.body}
          </Text>
          <Button
            label={text.checkIn.start}
            variant="light"
            onPress={onStartCheckIn}
            style={{ alignSelf: "flex-start", marginTop: spacing.sm }}
          />
        </Card>
      )}

      {!holiday && !checkedIn && suggestions.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <Text variant="heading" accessibilityRole="header">
            {text.suggestions.title}
          </Text>
          <SuggestionCarousel suggestions={suggestions} onPick={onCheckInWith} />
        </View>
      ) : null}

      {quests.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
          >
            <Text variant="heading" accessibilityRole="header" style={{ fontSize: 24 }}>
              {text.waiting}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={onSeeAllQuests}
              hitSlop={12}
              style={{ minHeight: 44, justifyContent: "center" }}
            >
              <Text variant="bodyStrong" color={colors.onPrimaryTint} style={{ fontSize: 18 }}>
                {text.seeAll}
              </Text>
            </Pressable>
          </View>
          {quests.map((quest) => (
            <Pressable
              key={quest.id}
              accessibilityRole="button"
              accessibilityLabel={copy.quests.card(
                quest.name,
                questDetail(quest, today),
                completeReward(quest),
              )}
              onPress={onSeeAllQuests}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.lg,
                padding: spacing.xl,
                borderRadius: radius.lg,
                backgroundColor: colors.surface,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <View
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 7,
                  backgroundColor: isBigOne(quest, today) ? colors.danger : colors.warning,
                }}
              />
              <View style={{ flex: 1, gap: spacing.xs }}>
                <Text variant="heading" numberOfLines={2}>
                  {quest.name}
                </Text>
                <Text muted>{questDetail(quest, today)}</Text>
              </View>
              <Text variant="heading" color={colors.onPrimaryTint}>
                {copy.quests.xp(completeReward(quest))}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

/**
 * "Still time today" as a row of cards you swipe through. Each card is a bit narrower than the
 * screen so the next one peeks in, which shows there's more. It bleeds to the screen edges.
 */
function SuggestionCarousel({
  suggestions,
  onPick,
}: {
  suggestions: HomeSuggestion[];
  onPick: (activityId: number) => void;
}) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const text = copy.home.suggestions;
  const single = suggestions.length === 1;
  const cardWidth = single ? width - spacing.xl * 2 : Math.min(320, width * 0.68);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={cardWidth + spacing.md}
      decelerationRate="fast"
      style={{ marginHorizontal: -spacing.xl }}
      contentContainerStyle={{ paddingHorizontal: spacing.xl, gap: spacing.md }}
    >
      {suggestions.map(({ activity, daysAgo }) => {
        const when = text.daysAgo(daysAgo);
        const xp = copy.common.points(activity.points);
        return (
          <Pressable
            key={activity.id}
            accessibilityRole="button"
            accessibilityLabel={text.a11y(activity.name, when, xp)}
            onPress={() => onPick(activity.id)}
            style={({ pressed }) => ({
              width: cardWidth,
              minHeight: 168,
              justifyContent: "space-between",
              gap: spacing.lg,
              padding: spacing.xl,
              borderRadius: radius.lg,
              backgroundColor: colors.surface,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: colors.primaryTint,
                }}
              >
                <Feather
                  name={iconOrDefault(activity.icon)}
                  size={22}
                  color={colors.onPrimaryTint}
                />
              </View>
              <Text variant="heading" color={colors.onPrimaryTint}>
                {text.xp(xp)}
              </Text>
            </View>
            <View style={{ gap: spacing.xs }}>
              <Text variant="bodyStrong" style={{ fontSize: 18 }} numberOfLines={2}>
                {activity.name}
              </Text>
              <Text muted>{when}</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
