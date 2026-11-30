import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { ProgressRing } from "@/components/ProgressRing";
import { Text } from "@/components/Text";
import type { SaveCheckInResult } from "@/db/repos/checkIns";
import { levelFor, titleFor } from "@/domain/levels";
import { copy } from "@/lib/copy/en";
import { spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { LevelUpOverlay } from "./LevelUpOverlay";

type Props = {
  result: SaveCheckInResult;
  /** The check-in streak after this save, once known. */
  streak: number | undefined;
  onDone: () => void;
};

/**
 * The day summed up: XP gained or lost, your level, the streak and any quest progress. A level-up
 * plays full screen first. No design, so it follows the app's style (decisions.md).
 */
export function SummaryView({ result, streak, onDone }: Props) {
  const nothingNotable = result.kind === "nothing_notable";
  const { colors } = useTheme();
  const text = copy.checkIn.summary;
  const before = levelFor(result.totalBefore);
  const after = levelFor(result.totalAfter);
  const levelledUp = after.level > before.level;
  const [showLevelUp, setShowLevelUp] = useState(levelledUp);
  const newTitle = titleFor(after.level) !== titleFor(before.level) ? titleFor(after.level) : null;
  const dayXp = result.xpApplied + result.questXp;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl }}>
        <View style={{ gap: spacing.sm }}>
          <Text variant="overline" muted>
            {text.today}
          </Text>
          <Text
            variant="display"
            accessibilityRole="header"
            color={dayXp < 0 ? colors.onDangerTint : colors.onPrimaryTint}
            style={{ fontSize: 44, lineHeight: 52 }}
          >
            {dayXp === 0 ? text.noXp : text.xp(dayXp)}
          </Text>
          {nothingNotable ? (
            <Text muted style={{ fontSize: 18 }}>
              {text.nothingNotableBody}
            </Text>
          ) : null}
        </View>

        <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.xl }}>
          <ProgressRing
            progress={after.progress}
            size={96}
            strokeWidth={10}
            accessibilityLabel={`${text.level(after.level)}, ${text.progress(after.into, after.needed, after.toGo)}`}
          />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text variant="overline" muted>
              {text.level(after.level)}
            </Text>
            <Text variant="heading">{copy.titles[titleFor(after.level)]}</Text>
            <Text muted>{text.progress(after.into, after.needed, after.toGo)}</Text>
          </View>
        </Card>

        {streak !== undefined && streak > 0 ? <Chip label={text.streak(streak)} /> : null}

        {result.quests.length > 0 ? (
          <Card style={{ gap: spacing.md }}>
            {result.quests.map((q) => (
              <View
                key={q.questId}
                style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.md }}
              >
                <Text variant="bodyStrong" style={{ flex: 1 }}>
                  {q.done ? text.questDone(q.name) : text.questStep(q.name)}
                </Text>
                <Text variant="bodyStrong" color={colors.onPrimaryTint}>
                  {text.questXp(q.xp)}
                </Text>
              </View>
            ))}
          </Card>
        ) : null}
      </ScrollView>
      <View style={{ padding: spacing.xl, paddingTop: spacing.md }}>
        <Button label={text.done} onPress={onDone} />
      </View>
      {showLevelUp ? (
        <LevelUpOverlay
          level={after.level}
          newTitle={newTitle}
          onContinue={() => setShowLevelUp(false)}
        />
      ) : null}
    </View>
  );
}
