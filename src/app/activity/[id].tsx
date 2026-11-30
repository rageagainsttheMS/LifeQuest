import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Screen } from "@/components/Screen";
import { ActivityHistoryView } from "@/features/activities/ActivityHistoryView";
import { ConnectedActivityEditor } from "@/features/activities/ConnectedActivityEditor";
import {
  useActivity,
  useActivityHistory,
  useCategories,
} from "@/features/activities/useActivities";
import { useToday } from "@/lib/useToday";

export default function ActivityHistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const activityId = Number(id);
  const { today } = useToday();
  const activity = useActivity(activityId);
  const history = useActivityHistory(activityId);
  const categories = useCategories();
  const [editing, setEditing] = useState(false);

  const categoryName =
    categories.data?.find((c) => c.id === activity.data?.categoryId)?.name ?? null;

  return (
    <Screen>
      <ActivityHistoryView
        activity={activity.data}
        categoryName={categoryName}
        history={history.data}
        today={today}
        failed={activity.isError || history.isError}
        onRetry={() => {
          void activity.refetch();
          void history.refetch();
        }}
        onBack={() => router.back()}
        onEdit={() => setEditing(true)}
      />
      <ConnectedActivityEditor
        visible={editing}
        activity={activity.data ?? null}
        onClose={() => setEditing(false)}
      />
    </Screen>
  );
}
