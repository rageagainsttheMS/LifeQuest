import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { copy } from "@/lib/copy/en";
import { radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Text } from "./Text";

type Props = {
  visible: boolean;
  title: string;
  onClose: () => void;
  /** The text button at the top right. Defaults to Cancel. */
  closeLabel?: string;
  children: ReactNode;
};

/**
 * A sheet from the bottom with a grab bar, a title and a Cancel button, as in the Edit activity
 * design. Built on `Modal` (as Cupping's sheets are). The keyboard pushes the sheet up.
 */
export function Sheet({ visible, title, onClose, closeLabel, children }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {/* Android draws edge to edge and doesn't resize for the keyboard, so pad by its height. */}
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: "flex-end" }} behavior="padding">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel ?? copy.common.cancel}
          onPress={onClose}
          style={{ ...fill, backgroundColor: "rgba(0,0,0,0.35)" }}
        />
        <View
          style={{
            maxHeight: "92%",
            borderTopLeftRadius: radius.lg + 8,
            borderTopRightRadius: radius.lg + 8,
            backgroundColor: colors.surface,
          }}
        >
          <View
            style={{
              alignSelf: "center",
              marginTop: spacing.md,
              width: 40,
              height: 5,
              borderRadius: 3,
              backgroundColor: colors.panel,
            }}
          />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: spacing.xl,
              paddingTop: spacing.lg,
              paddingBottom: spacing.sm,
            }}
          >
            <Text variant="title" accessibilityRole="header" style={{ flex: 1 }}>
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              hitSlop={12}
              style={{ minHeight: 44, justifyContent: "center" }}
            >
              <Text variant="bodyStrong" muted style={{ fontSize: 18 }}>
                {closeLabel ?? copy.common.cancel}
              </Text>
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              padding: spacing.xl,
              paddingTop: spacing.md,
              paddingBottom: spacing.xl + insets.bottom,
              gap: spacing.xl,
            }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const fill = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;
