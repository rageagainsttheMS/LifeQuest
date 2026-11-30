import { router } from "expo-router";
import { Screen } from "@/components/Screen";
import { ActivitiesStepView } from "@/features/check-in/ActivitiesStepView";
import { useCheckIn } from "@/features/check-in/CheckInProvider";
import { setAnswer, setNote, tally, tick, untick } from "@/features/check-in/form";
import { haptics } from "@/features/check-in/haptics";
import { useFinishCheckIn } from "@/features/check-in/useFinishCheckIn";

export default function CheckInActivities() {
  const { form, setForm, activities, categories, quests, editing, openOnStart, clearOpenOnStart } =
    useCheckIn();
  const { finish, busy } = useFinishCheckIn();

  return (
    <Screen>
      <ActivitiesStepView
        activities={activities}
        categories={categories}
        form={form}
        xp={tally(form, activities)}
        editing={editing}
        initialOpenId={openOnStart}
        hasQuests={quests.length > 0}
        busy={busy}
        onTick={(id) => {
          haptics.tick();
          setForm((f) => tick(f, id));
        }}
        onUntick={(id) => {
          haptics.untick();
          setForm((f) => untick(f, id));
        }}
        onAnswer={(id, questionId, answer) => setForm((f) => setAnswer(f, id, questionId, answer))}
        onNote={(id, questionId, note) => setForm((f) => setNote(f, id, questionId, note))}
        onNothingNotable={() => finish("nothing_notable")}
        onNext={() => {
          clearOpenOnStart();
          if (quests.length > 0) router.replace("/check-in/quests");
          else finish();
        }}
        onClose={() => router.back()}
      />
    </Screen>
  );
}
