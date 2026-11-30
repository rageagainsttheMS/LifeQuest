import { router } from "expo-router";
import { Alert } from "react-native";
import type { CheckInPayload } from "@/domain/checkIn.schema";
import { levelFor } from "@/domain/levels";
import { copy } from "@/lib/copy/en";
import { useCheckIn } from "./CheckInProvider";
import { toPayload } from "./form";
import { haptics } from "./haptics";
import { useSaveCheckIn } from "./useCheckInData";

/** Saves the check-in (from either step) and moves to the summary. */
export function useFinishCheckIn() {
  const { day, form, quests, setResult } = useCheckIn();
  const save = useSaveCheckIn();

  const finish = (kind: CheckInPayload["kind"] = "activities") =>
    save.mutate(
      toPayload(
        form,
        day,
        quests.map((q) => q.id),
        kind,
      ),
      {
        onSuccess: (result) => {
          const levelledUp = levelFor(result.totalAfter).level > levelFor(result.totalBefore).level;
          if (levelledUp) haptics.levelUp();
          else haptics.saved();
          setResult(result);
          router.replace("/check-in/summary");
        },
        onError: () => Alert.alert(copy.checkIn.saveFailed),
      },
    );

  return { finish, busy: save.isPending };
}
