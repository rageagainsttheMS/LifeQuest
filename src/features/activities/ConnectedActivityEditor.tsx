import { Alert } from "react-native";
import type { Activity } from "@/db/repos/activities";
import { copy } from "@/lib/copy/en";
import { ActivityEditor } from "./ActivityEditor";
import { useCategories, useCreateCategory, useSaveActivity, useSetArchived } from "./useActivities";

type Props = {
  visible: boolean;
  activity: Activity | null;
  onClose: () => void;
};

/** The editor wired to the database, so any screen can open it. */
export function ConnectedActivityEditor({ visible, activity, onClose }: Props) {
  const categories = useCategories();
  const save = useSaveActivity();
  const setArchived = useSetArchived();
  const createCategory = useCreateCategory();
  const failed = () => Alert.alert(copy.activities.editor.errors.saveFailed);

  return (
    <ActivityEditor
      visible={visible}
      activity={activity}
      categories={categories.data ?? []}
      busy={save.isPending || setArchived.isPending}
      onSave={(input) =>
        save.mutate({ input, id: activity?.id }, { onSuccess: onClose, onError: failed })
      }
      onSetArchived={(archived) =>
        activity &&
        setArchived.mutate({ id: activity.id, archived }, { onSuccess: onClose, onError: failed })
      }
      onCreateCategory={(name) => createCategory.mutateAsync(name)}
      onClose={onClose}
    />
  );
}
