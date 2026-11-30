import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Alert, Pressable, ScrollView, TextInput, View } from "react-native";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import type { Activity, Category } from "@/db/repos/activities";
import { groupActivities } from "@/features/activities/sections";
import { copy } from "@/lib/copy/en";
import { fonts, radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { ActivityPopup } from "./ActivityPopup";
import { CheckInHeader } from "./CheckInHeader";
import { filterActivities, isTicked } from "./form";
import type { CheckInForm } from "./form";

type Props = {
  activities: Activity[];
  categories: Category[];
  form: CheckInForm;
  xp: number;
  editing: boolean;
  /** Whether a quests step follows. */
  hasQuests: boolean;
  busy: boolean;
  onTick: (activityId: number) => void;
  onUntick: (activityId: number) => void;
  onAnswer: (activityId: number, questionId: number, answer: boolean | null) => void;
  onNote: (activityId: number, questionId: number, note: string) => void;
  onNothingNotable: () => void;
  onNext: () => void;
  onClose: () => void;
  /** Open this activity's popup straight away (from a Home suggestion). */
  initialOpenId?: number | null;
};

/** Check-in step 1 (design 2): tick what you did; each tick shows its message straight away. */
export function ActivitiesStepView({
  activities,
  categories,
  form,
  xp,
  editing,
  hasQuests,
  busy,
  onTick,
  onUntick,
  onAnswer,
  onNote,
  onNothingNotable,
  onNext,
  onClose,
  initialOpenId = null,
}: Props) {
  const { colors } = useTheme();
  const text = copy.checkIn;
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<number | null>(initialOpenId);

  const shown = filterActivities(activities, query);
  const { sections } = groupActivities(shown, categories);
  const open = activities.find((a) => a.id === openId) ?? null;
  const openEntry = form.entries.find((e) => e.activityId === openId);

  const press = (activity: Activity) => {
    if (!isTicked(form, activity.id)) onTick(activity.id);
    setOpenId(activity.id);
  };

  const confirmNothingNotable = () =>
    Alert.alert(text.nothingNotableTitle, text.nothingNotableBody, [
      { text: copy.common.cancel, style: "cancel" },
      { text: text.nothingNotableConfirm, onPress: onNothingNotable },
    ]);

  return (
    <View style={{ flex: 1 }}>
      <CheckInHeader
        step={1}
        steps={hasQuests ? 2 : 1}
        xp={xp}
        leftLabel={text.close}
        onLeft={onClose}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl }}
      >
        <View style={{ gap: spacing.sm }}>
          <Text variant="display" accessibilityRole="header">
            {editing ? text.editTitle : text.title}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center" }}>
            <Text muted style={{ fontSize: 18 }}>
              {`${text.picked(form.entries.length)} · `}
            </Text>
            <Pressable accessibilityRole="button" onPress={confirmNothingNotable} disabled={busy}>
              <Text
                variant="bodyStrong"
                color={colors.onPrimaryTint}
                style={{ fontSize: 18, textDecorationLine: "underline" }}
              >
                {text.nothingNotable}
              </Text>
            </Pressable>
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
            minHeight: 60,
            paddingHorizontal: spacing.xl,
            borderRadius: radius.pill,
            backgroundColor: colors.surface,
          }}
        >
          <Feather name="search" size={22} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={text.search}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={text.search}
            style={{ flex: 1, color: colors.text, fontFamily: fonts.regular, fontSize: 18 }}
          />
        </View>

        {activities.length === 0 ? (
          <Text muted>{text.noActivities}</Text>
        ) : sections.length === 0 ? (
          <Text muted>{text.noMatches}</Text>
        ) : (
          sections.map((section) => (
            <View key={section.key} style={{ gap: spacing.md }}>
              <Text variant="overline" muted accessibilityRole="header">
                {section.category?.name ?? copy.activities.noCategory}
              </Text>
              {section.activities.map((activity) => (
                <TickRow
                  key={activity.id}
                  activity={activity}
                  ticked={isTicked(form, activity.id)}
                  onPress={() => press(activity)}
                />
              ))}
            </View>
          ))
        )}
      </ScrollView>

      <View style={{ padding: spacing.xl, paddingTop: spacing.md }}>
        <Button
          label={hasQuests ? text.nextQuests : text.seeYourDay}
          disabled={form.entries.length === 0}
          busy={busy}
          onPress={onNext}
        />
      </View>

      <ActivityPopup
        activity={open}
        answers={openEntry?.answers ?? {}}
        notes={openEntry?.notes ?? {}}
        onAnswer={(questionId, answer) => open && onAnswer(open.id, questionId, answer)}
        onNote={(questionId, note) => open && onNote(open.id, questionId, note)}
        onSave={() => setOpenId(null)}
        onUntick={() => {
          if (open) onUntick(open.id);
          setOpenId(null);
        }}
      />
    </View>
  );
}

function TickRow({
  activity,
  ticked,
  onPress,
}: {
  activity: Activity;
  ticked: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const positive = activity.points > 0;
  const tint = positive ? colors.primary : colors.danger;
  const points = copy.common.points(activity.points);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: ticked }}
      accessibilityLabel={copy.checkIn.row(activity.name, points, ticked)}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 72,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.lg,
        paddingHorizontal: spacing.xl,
        borderRadius: radius.lg,
        borderWidth: 2,
        borderColor: ticked ? tint : "transparent",
        backgroundColor: colors.surface,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          borderWidth: 2,
          borderColor: ticked ? tint : colors.border,
          backgroundColor: ticked ? tint : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {ticked ? <Feather name="check" size={18} color={colors.onPrimary} /> : null}
      </View>
      <Text variant="bodyStrong" style={{ flex: 1, fontSize: 18 }} numberOfLines={2}>
        {activity.name}
      </Text>
      <Text
        variant="bodyStrong"
        style={{ fontSize: 18 }}
        color={positive ? colors.onPrimaryTint : colors.onDangerTint}
      >
        {points}
      </Text>
    </Pressable>
  );
}
