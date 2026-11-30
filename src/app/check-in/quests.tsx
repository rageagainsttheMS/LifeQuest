import { router } from "expo-router";
import { Screen } from "@/components/Screen";
import { useCheckIn } from "@/features/check-in/CheckInProvider";
import { setQuestResult, tally } from "@/features/check-in/form";
import { QuestsStepView } from "@/features/check-in/QuestsStepView";
import { useFinishCheckIn } from "@/features/check-in/useFinishCheckIn";

export default function CheckInQuests() {
  const { day, form, setForm, activities, quests } = useCheckIn();
  const { finish, busy } = useFinishCheckIn();

  return (
    <Screen>
      <QuestsStepView
        quests={quests}
        choices={form.quests}
        today={day}
        xp={tally(form, activities)}
        busy={busy}
        onChoose={(questId, choice) => setForm((f) => setQuestResult(f, questId, choice))}
        onBack={() => router.replace("/check-in")}
        onFinish={() => finish()}
      />
    </Screen>
  );
}
