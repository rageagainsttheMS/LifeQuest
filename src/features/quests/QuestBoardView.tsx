import { useState } from "react";
import { ActivityIndicator, Pressable, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Button } from "@/components/Button";
import { ProgressRing } from "@/components/ProgressRing";
import { Text } from "@/components/Text";
import type { FinishedQuest, QuestSummary } from "@/db/repos/quests";
import type { Day } from "@/domain/dates";
import { LIMITS } from "@/domain/limits";
import { completeReward } from "@/domain/quests";
import { copy } from "@/lib/copy/en";
import { fonts, radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { boardOrder, questDetail, ringProgress, shortDate } from "./format";

type Props = {
  quests: QuestSummary[] | undefined;
  finished: FinishedQuest[] | undefined;
  today: Day;
  failed: boolean;
  busy: boolean;
  onRetry: () => void;
  onAdd: (name: string) => void;
  onOpen: (quest: QuestSummary) => void;
  onDidStep: (quest: QuestSummary) => void;
  onSplit: (quest: QuestSummary) => void;
};

/** Room under the content for the floating tab bar. */
const TAB_BAR_SPACE = 120;

/** The Quest Board, "Putting off" (design 5). Boss styling and bounties come in M12. */
export function QuestBoardView({
  quests,
  finished,
  today,
  failed,
  busy,
  onRetry,
  onAdd,
  onOpen,
  onDidStep,
  onSplit,
}: Props) {
  const { colors } = useTheme();
  const text = copy.quests;
  const [name, setName] = useState("");
  const [showFinished, setShowFinished] = useState(false);

  const add = () => {
    if (!name.trim()) return;
    onAdd(name.trim());
    setName("");
  };

  return (
    <KeyboardAwareScrollView
      bottomOffset={spacing.xl}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: spacing.xl, paddingBottom: TAB_BAR_SPACE, gap: spacing.xl }}
    >
      <View style={{ gap: spacing.sm }}>
        <Text variant="display" accessibilityRole="header">
          {text.title}
        </Text>
        <Text muted style={{ fontSize: 18 }}>
          {text.subtitle}
        </Text>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          minHeight: 72,
          paddingLeft: spacing.xl,
          paddingRight: spacing.sm,
          borderRadius: radius.pill,
          backgroundColor: colors.surface,
        }}
      >
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={text.addPlaceholder}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={text.addPlaceholder}
          maxLength={LIMITS.questNameMax}
          onSubmitEditing={add}
          returnKeyType="done"
          style={{ flex: 1, color: colors.text, fontFamily: fonts.regular, fontSize: 18 }}
        />
        <Button
          label={text.add}
          onPress={add}
          disabled={!name.trim() || busy}
          style={{ minHeight: 56, paddingHorizontal: spacing.xl }}
        />
      </View>

      {failed ? (
        <View style={{ gap: spacing.md }}>
          <Text muted>{copy.common.loadFailed}</Text>
          <Button label={copy.common.retry} variant="outline" onPress={onRetry} />
        </View>
      ) : !quests ? (
        <ActivityIndicator accessibilityLabel={copy.common.loading} color={colors.primary} />
      ) : quests.length === 0 ? (
        <Text muted style={{ fontSize: 18 }}>
          {text.empty}
        </Text>
      ) : (
        boardOrder(quests).map((quest) => (
          <QuestCard
            key={quest.id}
            quest={quest}
            today={today}
            busy={busy}
            onOpen={() => onOpen(quest)}
            onDidStep={() => onDidStep(quest)}
            onSplit={() => onSplit(quest)}
          />
        ))
      )}

      {finished && finished.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showFinished }}
            onPress={() => setShowFinished((shown) => !shown)}
            style={{
              minHeight: 44,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text variant="overline" muted>
              {text.finished(finished.length)}
            </Text>
            <Text variant="bodyStrong" color={colors.onPrimaryTint}>
              {showFinished ? text.hide : text.show}
            </Text>
          </Pressable>
          {showFinished ? (
            <View style={{ borderRadius: radius.lg, backgroundColor: colors.surface }}>
              {finished.map((q, index) => (
                <View
                  key={q.id}
                  style={{
                    padding: spacing.xl,
                    gap: spacing.xs,
                    borderTopWidth: index === 0 ? 0 : 2,
                    borderTopColor: colors.background,
                  }}
                >
                  <Text variant="bodyStrong" style={{ fontSize: 18 }}>
                    {q.name}
                  </Text>
                  <Text muted>{text.finishedRow(shortDate(q.doneDay), q.xpEarned)}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </KeyboardAwareScrollView>
  );
}

function QuestCard({
  quest,
  today,
  busy,
  onOpen,
  onDidStep,
  onSplit,
}: {
  quest: QuestSummary;
  today: Day;
  busy: boolean;
  onOpen: () => void;
  onDidStep: () => void;
  onSplit: () => void;
}) {
  const { colors } = useTheme();
  const text = copy.quests;
  const detail = questDetail(quest, today);
  const xp = completeReward(quest);

  return (
    <View style={{ borderRadius: radius.lg, backgroundColor: colors.surface, overflow: "hidden" }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={text.card(quest.name, detail, xp)}
        onPress={onOpen}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.lg,
          padding: spacing.xl,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <ProgressRing
          progress={ringProgress(quest)}
          size={64}
          strokeWidth={8}
          color={colors.warning}
          trackColor={colors.track}
        />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text variant="heading" numberOfLines={2}>
            {quest.name}
          </Text>
          <Text muted>{detail}</Text>
        </View>
        <Text variant="heading" color={colors.onPrimaryTint}>
          {text.xp(xp)}
        </Text>
      </Pressable>
      {quest.nextStep ? (
        <View style={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.lg }}>
          <Text style={{ fontSize: 18 }}>
            {text.nextStep}
            <Text variant="bodyStrong" style={{ fontSize: 18 }}>
              {quest.nextStep}
            </Text>
          </Text>
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Button
              label={text.didStep}
              variant="dark"
              disabled={busy}
              onPress={onDidStep}
              style={{ flex: 1 }}
            />
            <Button label={text.split} variant="outline" disabled={busy} onPress={onSplit} />
          </View>
        </View>
      ) : null}
    </View>
  );
}
