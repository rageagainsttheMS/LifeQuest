import { TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { fonts, radius, spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Text } from "./Text";

type Props = TextInputProps & {
  /** Shown above the field. Leave out when the field sits under its own heading. */
  label?: string;
  error?: string;
};

/** A labelled input in the designs' style: cream fill, soft border, large text. */
export function TextField({ label, error, multiline, style, accessibilityLabel, ...rest }: Props) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      {label ? (
        <Text variant="label" muted>
          {label}
        </Text>
      ) : null}
      <TextInput
        accessibilityLabel={accessibilityLabel ?? label}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        {...rest}
        style={[
          {
            minHeight: multiline ? 88 : 56,
            paddingHorizontal: spacing.lg,
            paddingVertical: multiline ? spacing.md : 0,
            borderRadius: radius.md,
            borderWidth: 2,
            borderColor: error ? colors.danger : colors.border,
            backgroundColor: colors.field,
            color: colors.text,
            fontFamily: fonts.regular,
            fontSize: 18,
          },
          style,
        ]}
      />
      {error ? (
        <Text variant="caption" color={colors.danger}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
