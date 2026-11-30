import { Alert } from "react-native";
import { Screen } from "@/components/Screen";
import { requestNotificationPermission } from "@/features/notifications/permissions";
import { OnboardingView } from "@/features/onboarding/OnboardingView";
import { nextStep } from "@/features/onboarding/steps";
import { useSaveStarters } from "@/features/onboarding/useOnboarding";
import { useSaveSettings, useSettings } from "@/features/settings/useSettings";
import { copy } from "@/lib/copy/en";

export default function Welcome() {
  const { data: settings } = useSettings();
  const save = useSaveSettings();
  const starters = useSaveStarters();
  const failed = () => Alert.alert(copy.onboarding.saveFailed);

  if (!settings) return null;

  return (
    <Screen>
      <OnboardingView
        step={settings.onboardingStep}
        name={settings.name}
        checkInTime={settings.checkInTime}
        busy={save.isPending || starters.isPending}
        onSaveName={(name) =>
          save.mutate({ name, onboardingStep: nextStep("name") }, { onError: failed })
        }
        onSaveTime={async (checkInTime) => {
          // Ask before saving, so the prompt appears while the reason is on screen. A no, or a
          // failure, still moves on: the reminder can be allowed later in the phone's settings.
          try {
            await requestNotificationPermission();
          } catch {
            // Carry on without notifications.
          }
          save.mutate({ checkInTime, onboardingStep: nextStep("time") }, { onError: failed });
        }}
        onSaveStarters={(drafts, polarity) =>
          starters.mutate({ drafts, polarity }, { onError: failed })
        }
        onBack={(to) => save.mutate({ onboardingStep: to }, { onError: failed })}
        onFinish={() => save.mutate({ onboardingDone: true }, { onError: failed })}
      />
    </Screen>
  );
}
