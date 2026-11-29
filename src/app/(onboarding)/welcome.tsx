import { Button } from "@/components/Button";
import { Placeholder } from "@/components/Placeholder";
import { useSaveSettings } from "@/features/settings/useSettings";
import { copy } from "@/lib/copy/en";

// Until first launch is built (M4), this just marks onboarding done so the app can be explored.
export default function Welcome() {
  const save = useSaveSettings();
  return (
    <Placeholder title={copy.screens.onboarding} milestone="M4">
      <Button
        label={copy.placeholder.finishSetup}
        busy={save.isPending}
        onPress={() => save.mutate({ onboardingDone: true })}
      />
    </Placeholder>
  );
}
