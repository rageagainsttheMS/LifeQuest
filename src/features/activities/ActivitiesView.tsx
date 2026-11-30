import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { Button } from "@/components/Button";
import { CircleButton } from "@/components/CircleButton";
import { Text } from "@/components/Text";
import type { Activity, Category } from "@/db/repos/activities";
import { copy } from "@/lib/copy/en";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { groupActivities } from "./sections";

type Props = {
  activities: Activity[] | undefined;
  categories: Category[] | undefined;
  failed: boolean;
  onRetry: () => void;
  onOpen: (activity: Activity) => void;
  onAdd: () => void;
  onManageCategories: () => void;
};

/** Room under the content for the floating tab bar. */
const TAB_BAR_SPACE = 120;

/** The Activities tab: your activities by category, points in green or red. */
export function ActivitiesView({
  activities,
  categories,
  failed,
  onRetry,
  onOpen,
  onAdd,
  onManageCategories,
}: Props) {
  const { colors } = useTheme();
  const text = copy.activities;
  const [showArchived, setShowArchived] = useState(false);

  const header = (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text variant="display" accessibilityRole="header">
        {copy.screens.activities}
      </Text>
      <CircleButton
        icon="plus"
        tone="primary"
        accessibilityLabel={copy.a11y.addActivity}
        onPress={onAdd}
      />
    </View>
  );

  if (failed) {
    return (
      <View style={{ flex: 1, padding: spacing.xl, gap: spacing.xl }}>
        {header}
        <Text muted>{copy.common.loadFailed}</Text>
        <Button label={copy.common.retry} variant="outline" onPress={onRetry} />
      </View>
    );
  }

  if (!activities || !categories) {
    return (
      <View style={{ flex: 1, padding: spacing.xl, gap: spacing.xl }}>
        {header}
        <ActivityIndicator accessibilityLabel={copy.common.loading} color={colors.primary} />
      </View>
    );
  }

  const { sections, archived } = groupActivities(activities, categories);

  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.xl,
        paddingBottom: TAB_BAR_SPACE,
        gap: spacing.xl,
      }}
    >
      {header}

      {sections.length === 0 ? (
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">{text.emptyTitle}</Text>
          <Text muted>{text.emptyBody}</Text>
          <Button label={text.add} onPress={onAdd} style={{ marginTop: spacing.md }} />
        </View>
      ) : (
        sections.map((section) => (
          <View key={section.key} style={{ gap: spacing.md }}>
            <Text variant="overline" muted accessibilityRole="header">
              {section.category?.name ?? text.noCategory}
            </Text>
            <RowGroup activities={section.activities} onOpen={onOpen} />
          </View>
        ))
      )}

      {archived.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showArchived }}
            onPress={() => setShowArchived((shown) => !shown)}
            style={{
              minHeight: 44,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text variant="overline" muted>
              {text.archived(archived.length)}
            </Text>
            <Text variant="bodyStrong" color={colors.onPrimaryTint}>
              {showArchived ? text.hideArchived : text.showArchived}
            </Text>
          </Pressable>
          {showArchived ? <RowGroup activities={archived} onOpen={onOpen} muted /> : null}
        </View>
      ) : null}

      {categories.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={onManageCategories}
          style={{ minHeight: 44, alignSelf: "center", justifyContent: "center" }}
        >
          <Text variant="bodyStrong" color={colors.onPrimaryTint}>
            {text.manageCategories}
          </Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

function RowGroup({
  activities,
  onOpen,
  muted,
}: {
  activities: Activity[];
  onOpen: (activity: Activity) => void;
  muted?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ borderRadius: radius.lg, backgroundColor: colors.surface, overflow: "hidden" }}>
      {activities.map((activity, index) => (
        <Pressable
          key={activity.id}
          accessibilityRole="button"
          accessibilityLabel={copy.a11y.activityRow(activity.name, activity.points)}
          onPress={() => onOpen(activity)}
          style={({ pressed }) => ({
            minHeight: 76,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.md,
            paddingHorizontal: spacing.xl,
            borderTopWidth: index === 0 ? 0 : 2,
            borderTopColor: colors.background,
            opacity: pressed ? 0.7 : muted ? 0.6 : 1,
          })}
        >
          <Text variant="bodyStrong" style={{ flex: 1, fontSize: 18 }} numberOfLines={2}>
            {activity.name}
          </Text>
          <Text
            variant="bodyStrong"
            style={{ fontSize: 18 }}
            color={activity.points > 0 ? colors.onPrimaryTint : colors.onDangerTint}
          >
            {copy.common.points(activity.points)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
