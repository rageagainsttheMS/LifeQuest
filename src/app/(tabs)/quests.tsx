import { useState } from "react";
import { Alert } from "react-native";
import { Screen } from "@/components/Screen";
import type { QuestProgress, QuestSummary } from "@/db/repos/quests";
import { LIMITS } from "@/domain/limits";
import { levelFor } from "@/domain/levels";
import { haptics } from "@/features/check-in/haptics";
import { Celebration } from "@/features/quests/Celebration";
import type { CelebrationInfo } from "@/features/quests/Celebration";
import { QuestBoardView } from "@/features/quests/QuestBoardView";
import { QuestSheet } from "@/features/quests/QuestSheet";
import {
  useArchiveQuest,
  useCreateQuest,
  useFinishedQuests,
  useOpenQuests,
  useQuestProgress,
  useSaveQuest,
} from "@/features/quests/useQuests";
import { copy } from "@/lib/copy/en";
import { useToday } from "@/lib/useToday";

export default function QuestsScreen() {
  const { today } = useToday();
  const open = useOpenQuests();
  const finished = useFinishedQuests();
  const create = useCreateQuest();
  const save = useSaveQuest();
  const archive = useArchiveQuest();
  const progress = useQuestProgress();
  const [sheet, setSheet] = useState<{ quest: QuestSummary; splitting: boolean } | null>(null);
  const [celebration, setCelebration] = useState<CelebrationInfo | null>(null);
  const failed = () => Alert.alert(copy.quests.failed);

  const celebrate = (result: QuestProgress) => {
    const before = levelFor(result.totalBefore).level;
    const after = levelFor(result.totalAfter).level;
    if (result.done || after > before) haptics.levelUp();
    else haptics.saved();
    setCelebration({
      name: result.name,
      xp: result.xp,
      done: result.done,
      newLevel: after > before ? after : null,
    });
  };

  // The sheet's quest is re-read from the board after saves, so it's never stale.
  const sheetQuest = sheet ? (open.data?.find((q) => q.id === sheet.quest.id) ?? null) : null;

  return (
    <Screen noBottomInset>
      <QuestBoardView
        quests={open.data}
        finished={finished.data}
        today={today}
        failed={open.isError}
        busy={create.isPending || progress.step.isPending || progress.done.isPending}
        onRetry={() => void open.refetch()}
        onAdd={(name) =>
          create.mutate(
            { name, baseReward: LIMITS.questRewardDefault, deadline: null },
            { onError: failed },
          )
        }
        onOpen={(quest) => setSheet({ quest, splitting: false })}
        onDidStep={(quest) =>
          progress.step.mutate(quest.id, { onSuccess: celebrate, onError: failed })
        }
        onSplit={(quest) => setSheet({ quest, splitting: true })}
      />
      <QuestSheet
        quest={sheetQuest}
        splitting={sheet?.splitting ?? false}
        busy={save.isPending || archive.isPending || progress.done.isPending}
        onSave={({ input, steps, pinned }) =>
          sheetQuest &&
          save.mutate(
            { id: sheetQuest.id, input, steps, pinned },
            { onSuccess: () => setSheet(null), onError: failed },
          )
        }
        onMarkDone={() =>
          sheetQuest &&
          progress.done.mutate(sheetQuest.id, {
            onSuccess: (result) => {
              setSheet(null);
              celebrate(result);
            },
            onError: failed,
          })
        }
        onArchive={() =>
          sheetQuest &&
          archive.mutate(sheetQuest.id, { onSuccess: () => setSheet(null), onError: failed })
        }
        onClose={() => setSheet(null)}
      />
      <Celebration info={celebration} onClose={() => setCelebration(null)} />
    </Screen>
  );
}
