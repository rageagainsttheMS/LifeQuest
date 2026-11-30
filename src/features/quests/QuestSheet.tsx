import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Alert, Pressable, Switch, TextInput, View } from "react-native";
import { Button } from "@/components/Button";
import { DateField } from "@/components/DateField";
import { DragList } from "@/components/DragList";
import { Sheet } from "@/components/Sheet";
import { Stepper } from "@/components/Stepper";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import type { QuestSummary } from "@/db/repos/quests";
import { moveItem } from "@/domain/activities";
import { LIMITS } from "@/domain/limits";
import type { QuestInput } from "@/domain/quests";
import { copy } from "@/lib/copy/en";
import { fonts, radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { shortDate } from "./format";

export type QuestSave = {
  input: QuestInput;
  steps: { id?: number; text: string }[];
  pinned: boolean;
};

type Props = {
  quest: QuestSummary | null;
  /** Opened from Split: start with blank steps ready to fill in. */
  splitting: boolean;
  busy: boolean;
  onSave: (save: QuestSave) => void;
  onMarkDone: () => void;
  onArchive: () => void;
  onClose: () => void;
};

const STEP_ROW = 64;
const text = copy.quests.sheet;

/**
 * Edit a quest: name, reward, deadline, its unfinished steps and the pin, plus Mark it done and
 * Remove. No design, so it follows the Edit activity sheet (decisions.md). A `Modal` drops its
 * contents while closed, so each opening starts fresh.
 */
export function QuestSheet({ quest, onClose, ...rest }: Props) {
  return (
    <Sheet visible={quest !== null} title={quest?.name ?? text.title} onClose={onClose}>
      {quest ? <QuestForm quest={quest} {...rest} /> : null}
    </Sheet>
  );
}

type Row = { key: string; id?: number; text: string };

function QuestForm({
  quest,
  splitting,
  busy,
  onSave,
  onMarkDone,
  onArchive,
}: Omit<Props, "onClose"> & { quest: QuestSummary }) {
  const { colors } = useTheme();
  const [name, setName] = useState(quest.name);
  const [reward, setReward] = useState(quest.baseReward);
  const [deadline, setDeadline] = useState(quest.deadline);
  const [pinned, setPinned] = useState(quest.pinned);
  const [rows, setRows] = useState<Row[]>(() => {
    const open = quest.steps
      .filter((s) => !s.done)
      .map((s) => ({ key: `s${s.id}`, id: s.id, text: s.text }));
    if (!splitting) return open;
    const blanks = quest.stepsTotal === 0 ? 2 : 1;
    return [...open, ...Array.from({ length: blanks }, (_, i) => ({ key: `n${i}`, text: "" }))];
  });
  const [nextKey, setNextKey] = useState(10);
  const [errors, setErrors] = useState<{ name?: boolean; steps?: boolean }>({});
  const doneSteps = quest.steps.filter((s) => s.done).length;

  const step = (direction: 1 | -1) =>
    setReward((r) =>
      Math.min(
        LIMITS.questRewardMax,
        Math.max(LIMITS.questRewardStep, r + direction * LIMITS.questRewardStep),
      ),
    );

  const save = () => {
    const badName = !name.trim();
    const badSteps = rows.some((r) => !r.text.trim());
    setErrors({ name: badName, steps: badSteps });
    if (badName || badSteps) return;
    onSave({
      input: { name: name.trim(), baseReward: reward, deadline },
      steps: rows.map((r) => (r.id === undefined ? { text: r.text } : { id: r.id, text: r.text })),
      pinned,
    });
  };

  return (
    <>
      <TextField
        label={text.name}
        value={name}
        onChangeText={setName}
        maxLength={LIMITS.questNameMax}
        error={errors.name ? text.errors.name : undefined}
      />

      <View style={{ gap: spacing.sm }}>
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <Text variant="label" muted>
            {text.reward}
          </Text>
          <Stepper
            display={copy.quests.xp(reward)}
            color={colors.onPrimaryTint}
            onDecrease={() => step(-1)}
            onIncrease={() => step(1)}
            decreaseLabel={text.rewardLess}
            increaseLabel={text.rewardMore}
            accessibilityLabel={text.reward}
          />
        </View>
        <Text muted>{text.rewardHelp}</Text>
      </View>

      <View style={{ gap: spacing.sm }}>
        <Text variant="label" muted>
          {text.deadline}
        </Text>
        <DateField
          value={deadline}
          display={deadline ? shortDate(deadline) : text.noDeadline}
          onChange={setDeadline}
          label={text.deadline}
          confirmLabel={copy.time.pickerConfirm}
          cancelLabel={copy.time.pickerCancel}
        />
        {deadline ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setDeadline(null)}
            style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}
          >
            <Text variant="bodyStrong" muted>
              {text.clearDeadline}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="label" muted>
            {text.steps}
          </Text>
          <Text muted>
            {doneSteps > 0 ? `${text.doneSteps(doneSteps)}. ${text.stepsHelp}` : text.stepsHelp}
          </Text>
        </View>
        <DragList
          items={rows}
          keyOf={(r) => r.key}
          rowHeight={STEP_ROW}
          onMove={(from, to) => setRows((all) => moveItem(all, from, to))}
          labels={{
            handle: text.moveStep,
            moveUp: copy.activities.editor.moveUp,
            moveDown: copy.activities.editor.moveDown,
          }}
          renderRow={(row, index, handle) => (
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: spacing.sm,
                borderRadius: radius.md,
                backgroundColor: colors.background,
                borderWidth: errors.steps && !row.text.trim() ? 2 : 0,
                borderColor: colors.danger,
              }}
            >
              {handle}
              <TextInput
                maxFontSizeMultiplier={1.3}
                value={row.text}
                onChangeText={(value) =>
                  setRows((all) => all.map((r, i) => (i === index ? { ...r, text: value } : r)))
                }
                placeholder={text.stepPlaceholder}
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={`${text.steps} ${index + 1}`}
                maxLength={LIMITS.questStepMax}
                style={{
                  flex: 1,
                  height: "100%",
                  color: colors.text,
                  fontFamily: fonts.bold,
                  fontSize: 18,
                }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={text.removeStep}
                onPress={() => setRows((all) => all.filter((_, i) => i !== index))}
                hitSlop={8}
                style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              >
                <Feather name="x" size={22} color={colors.text} />
              </Pressable>
            </View>
          )}
        />
        {errors.steps ? (
          <Text variant="caption" color={colors.danger}>
            {text.errors.step}
          </Text>
        ) : null}
        {doneSteps + rows.length < LIMITS.questStepsMax ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setRows((all) => [...all, { key: `n${nextKey}`, text: "" }]);
              setNextKey((k) => k + 1);
            }}
            style={({ pressed }) => ({
              minHeight: 64,
              borderRadius: radius.md,
              borderWidth: 2,
              borderStyle: "dashed",
              borderColor: colors.panel,
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Text variant="bodyStrong" color={colors.onPrimaryTint} style={{ fontSize: 18 }}>
              {text.addStep}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text variant="bodyStrong">{text.pin}</Text>
          <Text muted>{text.pinHelp}</Text>
        </View>
        <Switch
          accessibilityLabel={text.pin}
          value={pinned}
          onValueChange={setPinned}
          trackColor={{ true: colors.primary, false: colors.panel }}
          thumbColor={colors.surface}
        />
      </View>

      <Button label={text.save} busy={busy} onPress={save} />
      <Button label={text.markDone} variant="dark" disabled={busy} onPress={onMarkDone} />
      <Button
        label={text.archive}
        variant="outline"
        disabled={busy}
        onPress={() =>
          Alert.alert(text.archiveTitle, text.archiveBody, [
            { text: copy.common.cancel, style: "cancel" },
            { text: text.archive, style: "destructive", onPress: onArchive },
          ])
        }
      />
    </>
  );
}
