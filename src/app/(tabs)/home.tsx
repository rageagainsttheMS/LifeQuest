import { router } from "expo-router";
import { View } from "react-native";
import { Button } from "@/components/Button";
import { CircleButton } from "@/components/CircleButton";
import { Placeholder } from "@/components/Placeholder";
import { copy } from "@/lib/copy/en";
import { spacing } from "@/lib/theme/tokens";

export default function HomeScreen() {
  return (
    <Placeholder title={copy.screens.home} milestone="M7" inTabs>
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <CircleButton
          icon="bar-chart-2"
          accessibilityLabel={copy.a11y.openStats}
          onPress={() => router.push("/stats")}
        />
        <CircleButton
          icon="settings"
          accessibilityLabel={copy.a11y.openSettings}
          onPress={() => router.push("/settings")}
        />
      </View>
      <Button label={copy.screens.checkIn} onPress={() => router.push("/check-in")} />
    </Placeholder>
  );
}
