import { useEffect, useState } from "react";
import { Animated, Modal, View } from "react-native";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import type { Title } from "@/domain/levels";
import { copy } from "@/lib/copy/en";
import { spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";

type Props = {
  level: number;
  /** Set when this level brought a new title. */
  newTitle: Title | null;
  onContinue: () => void;
};

/**
 * The full-screen level-up at the end of a check-in. The number grows in and the screen fades up.
 * No design, so it's the app's green with the cream text (decisions.md).
 */
export function LevelUpOverlay({ level, newTitle, onContinue }: Props) {
  const { colors } = useTheme();
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(progress, { toValue: 1, useNativeDriver: true, friction: 5 }).start();
  }, [progress]);

  const text = copy.checkIn.levelUp;
  return (
    <Modal visible animationType="fade" onRequestClose={onContinue} statusBarTranslucent>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.primary,
          alignItems: "center",
          justifyContent: "center",
          padding: spacing.xl,
          gap: spacing.xl,
        }}
      >
        <Text variant="title" color={colors.onPrimary} accessibilityRole="header">
          {text.title}
        </Text>
        <Animated.View
          style={{
            opacity: progress,
            transform: [
              { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
            ],
          }}
        >
          <Text
            variant="display"
            color={colors.onPrimary}
            style={{ fontSize: 64, lineHeight: 76, textAlign: "center" }}
          >
            {text.level(level)}
          </Text>
        </Animated.View>
        {newTitle ? (
          <Text variant="heading" color={colors.onPrimary} style={{ textAlign: "center" }}>
            {text.newTitle(copy.titles[newTitle])}
          </Text>
        ) : null}
        <Button
          label={text.continue}
          variant="light"
          onPress={onContinue}
          style={{ alignSelf: "stretch", marginTop: spacing.xl }}
        />
      </View>
    </Modal>
  );
}
