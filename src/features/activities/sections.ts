import type { Activity, Category } from "@/db/repos/activities";

export type ActivitySection = {
  key: string;
  /** null for activities with no category ("Other"). */
  category: Category | null;
  activities: Activity[];
};

/**
 * The Activities list: one section per category in category order, uncategorised last, empty
 * categories left out. Archived activities are returned separately.
 */
export function groupActivities(
  activities: Activity[],
  categories: Category[],
): { sections: ActivitySection[]; archived: Activity[] } {
  const active = activities.filter((a) => !a.archived);
  const known = new Set(categories.map((c) => c.id));

  const sections: ActivitySection[] = categories
    .map((category) => ({
      key: `category-${category.id}`,
      category,
      activities: active.filter((a) => a.categoryId === category.id),
    }))
    .filter((s) => s.activities.length > 0);

  const none = active.filter((a) => a.categoryId === null || !known.has(a.categoryId));
  if (none.length > 0) sections.push({ key: "none", category: null, activities: none });

  return { sections, archived: activities.filter((a) => a.archived) };
}
