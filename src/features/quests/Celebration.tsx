import { useEffect, useState } from "react";
import { Animated, Modal, Pressable, View } from "react-native";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { copy } from "@/lib/copy/en";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";

export type CelebrationInfo = {
  name: string;
  xp: number;
  /** A whole quest finished (the big one), or one step. */
  done: boolean;
  /** Set when this pushed you up a level. */
  newLevel: number | null;
};

type Props = { info: CelebrationInfo | null; onClose: () => void };

const DOTS = 12;
const BURST = 120;

/**
 * The celebration when a quest is done (product doc: "a big celebration"), and a smaller one for a
 * step: a burst of dots, the XP and your new level if it went up. No design, so it uses the app's
 * colours (decisions.md).
 */
export function Celebration({ info, onClose }: Props) {
  if (!info) return null;
  return <Burst info={info} onClose={onClose} />;
}

function Burst({ info, onClose }: { info: CelebrationInfo; onClose: () => void }) {
  const { colors, ratings } = useTheme();
  const [progress] = useState(() => new Animated.Value(0));
  const text = copy.quests.celebrate;
  const dotColors = [colors.primary, colors.warning, colors.danger, ratings.good];

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: 700, useNativeDriver: true }).start();
  }, [progress]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={text.continue}
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.35)",
          alignItems: "center",
          justifyContent: "center",
          padding: spacing.xl,
        }}
      >
        <View style={{ alignItems: "center", justifyContent: "center" }}>
          {info.done
            ? Array.from({ length: DOTS }, (_, i) => {
                const angle = (i / DOTS) * 2 * Math.PI;
                return (
                  <Animated.View
                    key={i}
                    style={{
                      position: "absolute",
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: dotColors[i % dotColors.length],
                      opacity: progress.interpolate({
                        inputRange: [0, 0.7, 1],
                        outputRange: [0, 1, 0.8],
                      }),
                      transform: [
                        {
                          translateX: progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, Math.cos(angle) * BURST * 1.6],
                          }),
                        },
                        {
                          translateY: progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, Math.sin(angle) * BURST * 1.6],
                          }),
                        },
                      ],
                    }}
                  />
                );
              })
            : null}
          <Animated.View
            style={{
              alignItems: "center",
              gap: spacing.md,
              padding: spacing.xl,
              minWidth: 280,
              borderRadius: radius.lg + 8,
              backgroundColor: colors.surface,
              transform: [
                { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) },
              ],
            }}
          >
            <Text variant="title" accessibilityRole="header">
              {info.done ? text.done : text.step}
            </Text>
            <Text muted style={{ textAlign: "center", fontSize: 18 }}>
              {info.name}
            </Text>
            <Text
              variant="display"
              color={colors.onPrimaryTint}
              style={{ fontSize: 44, lineHeight: 52 }}
            >
              {text.xp(info.xp)}
            </Text>
            {info.newLevel !== null ? (
              <Text variant="bodyStrong" color={colors.onPrimaryTint}>
                {text.levelUp(info.newLevel)}
              </Text>
            ) : null}
            <Button label={text.continue} onPress={onClose} style={{ alignSelf: "stretch" }} />
          </Animated.View>
        </View>
      </Pressable>
    </Modal>
  );
}
