import { Pressable, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import type { QuestSummary } from "@/db/repos/quests";
import type { Day } from "@/domain/dates";
import { LIMITS } from "@/domain/limits";
import { ageDays, completeReward } from "@/domain/quests";
import type { QuestAnswer } from "@/domain/quests";
import { copy } from "@/lib/copy/en";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { CheckInHeader } from "./CheckInHeader";
import type { QuestChoice } from "./form";

type Props = {
  quests: QuestSummary[];
  choices: Record<string, QuestChoice | undefined>;
  today: Day;
  xp: number;
  busy: boolean;
  onChoose: (questId: number, choice: QuestChoice) => void;
  onBack: () => void;
  onFinish: () => void;
};

/**
 * Check-in step 2: up to three quests, each Done / Did a piece / Not today. "Did a piece" on a
 * quest with no steps asks you to split it, the first step being the piece you did. No design, so
 * it follows the app's style (decisions.md).
 */
export function QuestsStepView({
  quests,
  choices,
  today,
  xp,
  busy,
  onChoose,
  onBack,
  onFinish,
}: Props) {
  const text = copy.checkIn.quests;
  const splitsReady = quests.every((q) => splitReady(q, choices[q.id]));

  return (
    <View style={{ flex: 1 }}>
      <CheckInHeader step={2} steps={2} xp={xp} leftLabel={copy.common.back} onLeft={onBack} />
      <KeyboardAwareScrollView
        bottomOffset={spacing.xl}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl }}
      >
        <View style={{ gap: spacing.sm }}>
          <Text variant="display" accessibilityRole="header">
            {text.title}
          </Text>
          <Text muted style={{ fontSize: 18 }}>
            {text.body}
          </Text>
        </View>
        {quests.map((quest) => (
          <QuestCard
            key={quest.id}
            quest={quest}
            today={today}
            choice={choices[quest.id]}
            onChoose={(choice) => onChoose(quest.id, choice)}
          />
        ))}
      </KeyboardAwareScrollView>
      <View style={{ padding: spacing.xl, paddingTop: spacing.md }}>
        <Button
          label={copy.checkIn.seeYourDay}
          disabled={!splitsReady}
          busy={busy}
          onPress={onFinish}
        />
      </View>
    </View>
  );
}

/** A split needs the piece you did and at least one more step, all named. */
export function splitReady(quest: QuestSummary, choice: QuestChoice | undefined): boolean {
  if (choice?.result !== "step" || quest.stepsTotal > 0) return true;
  const steps = choice.split ?? [];
  return steps.length >= 2 && steps.every((s) => s.trim().length > 0);
}

function QuestCard({
  quest,
  today,
  choice,
  onChoose,
}: {
  quest: QuestSummary;
  today: Day;
  choice: QuestChoice | undefined;
  onChoose: (choice: QuestChoice) => void;
}) {
  const text = copy.checkIn.quests;
  const needsSplit = choice?.result === "step" && quest.stepsTotal === 0;
  const split = choice?.split ?? ["", ""];

  const choose = (result: QuestAnswer) =>
    onChoose(
      result === "step" && quest.stepsTotal === 0
        ? { result, split: choice?.split ?? ["", ""] }
        : { result },
    );
  const setSplit = (steps: string[]) => onChoose({ result: "step", split: steps });

  return (
    <Card style={{ gap: spacing.lg }}>
      <View style={{ gap: spacing.xs }}>
        <Text variant="heading">{quest.name}</Text>
        <Text muted>{text.age(ageDays(quest, today), completeReward(quest))}</Text>
        {quest.nextStep ? <Text>{text.nextStep(quest.nextStep)}</Text> : null}
      </View>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={quest.name}
        style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}
      >
        <Choice
          label={text.done}
          selected={choice?.result === "done"}
          onPress={() => choose("done")}
        />
        <Choice
          label={text.piece}
          selected={choice?.result === "step"}
          onPress={() => choose("step")}
        />
        <Choice
          label={text.notToday}
          selected={choice?.result === "not_today"}
          onPress={() => choose("not_today")}
        />
      </View>
      {needsSplit ? (
        <View style={{ gap: spacing.md }}>
          <View style={{ gap: spacing.xs }}>
            <Text variant="label" muted>
              {text.splitTitle}
            </Text>
            <Text muted>{text.splitHelp}</Text>
          </View>
          {split.map((step, i) => (
            <TextField
              key={i}
              accessibilityLabel={i === 0 ? text.firstStep : text.laterStep(i + 1)}
              placeholder={i === 0 ? text.firstStep : text.laterStep(i + 1)}
              value={step}
              maxLength={LIMITS.questStepMax}
              onChangeText={(value) => setSplit(split.map((s, j) => (j === i ? value : s)))}
            />
          ))}
          {split.length < LIMITS.questStepsMax ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setSplit([...split, ""])}
              style={{ minHeight: 44, justifyContent: "center" }}
            >
              <Text variant="bodyStrong">{text.addStep}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        minHeight: 48,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        justifyContent: "center",
        borderWidth: 2,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primary : colors.surface,
      }}
    >
      <Text variant="bodyStrong" color={selected ? colors.onPrimary : colors.text}>
        {label}
      </Text>
    </Pressable>
  );
}
