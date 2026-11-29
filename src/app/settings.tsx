import { router } from "expo-router";
import { CircleButton } from "@/components/CircleButton";
import { Placeholder } from "@/components/Placeholder";
import { copy } from "@/lib/copy/en";

export default function SettingsScreen() {
  return (
    <Placeholder title={copy.screens.settings} milestone="M8">
      <CircleButton
        icon="chevron-left"
        accessibilityLabel={copy.common.back}
        onPress={router.back}
      />
    </Placeholder>
  );
}
