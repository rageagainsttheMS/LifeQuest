import { router } from "expo-router";
import { useState } from "react";
import { Screen } from "@/components/Screen";
import type { Activity } from "@/db/repos/activities";
import { ActivitiesView } from "@/features/activities/ActivitiesView";
import { CategoriesSheet } from "@/features/activities/CategoriesSheet";
import { ConnectedActivityEditor } from "@/features/activities/ConnectedActivityEditor";
import {
  useActivities,
  useCategories,
  useCategoryActions,
} from "@/features/activities/useActivities";

export default function ActivitiesScreen() {
  const activities = useActivities();
  const categories = useCategories();
  const categoryActions = useCategoryActions();
  const [editor, setEditor] = useState<{ open: boolean; activity: Activity | null }>({
    open: false,
    activity: null,
  });
  const [managing, setManaging] = useState(false);

  return (
    <Screen noBottomInset>
      <ActivitiesView
        activities={activities.data}
        categories={categories.data}
        failed={activities.isError || categories.isError}
        onRetry={() => {
          void activities.refetch();
          void categories.refetch();
        }}
        onOpen={(activity) =>
          router.push({ pathname: "/activity/[id]", params: { id: String(activity.id) } })
        }
        onAdd={() => setEditor({ open: true, activity: null })}
        onManageCategories={() => setManaging(true)}
      />
      <ConnectedActivityEditor
        visible={editor.open}
        activity={editor.activity}
        onClose={() => setEditor((e) => ({ ...e, open: false }))}
      />
      <CategoriesSheet
        visible={managing}
        categories={categories.data ?? []}
        onRename={(id, name) => categoryActions.rename.mutate({ id, name })}
        onRemove={(id) => categoryActions.remove.mutate(id)}
        onReorder={(ids) => categoryActions.reorder.mutate(ids)}
        onClose={() => setManaging(false)}
      />
    </Screen>
  );
}
