import { ActivityIndicator, View } from "react-native";
import { copy } from "@/lib/copy/en";
import { spacing } from "@/lib/theme/tokens";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { Button } from "./Button";
import { Text } from "./Text";

/** A spinner while a screen reads the database (usually too quick to see). */
export function Loading() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl }}>
      <ActivityIndicator accessibilityLabel={copy.common.loading} color={colors.primary} />
    </View>
  );
}

/** When a screen can't read the database: says so and offers a retry, never a blank page. */
export function LoadFailed({ onRetry, onClose }: { onRetry: () => void; onClose?: () => void }) {
  return (
    <View style={{ flex: 1, justifyContent: "center", padding: spacing.xl, gap: spacing.lg }}>
      <Text muted style={{ fontSize: 18 }}>
        {copy.common.loadFailed}
      </Text>
      <Button label={copy.common.retry} onPress={onRetry} />
      {onClose ? <Button label={copy.common.close} variant="outline" onPress={onClose} /> : null}
    </View>
  );
}
