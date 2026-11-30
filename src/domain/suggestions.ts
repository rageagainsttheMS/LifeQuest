import { daysBetween } from "./dates";
import type { Day } from "./dates";

export type SuggestableActivity = { id: number; points: number; archived: boolean };

export type Suggestion = {
  activityId: number;
  /** The last day you logged it, or null if never. */
  lastDone: Day | null;
  daysAgo: number | null;
};

/**
 * Home's suggestions (Product Design, "5. Suggestions on Home"): up to `max` of your own
 * Nourishing activities not done today, longest since you last did them first, then ones you've
 * never logged, in list order. Only ever your own activities: no preset habits. Phase 2 (M11)
 * puts one whose streak would break tonight first.
 */
export function suggestActivities(
  activities: SuggestableActivity[],
  lastDone: Map<number, Day>,
  today: Day,
  max: number,
): Suggestion[] {
  const candidates = activities
    .map((a, order) => ({ a, order, last: lastDone.get(a.id) ?? null }))
    .filter(({ a, last }) => a.points > 0 && !a.archived && last !== today);

  const done = candidates
    .filter((c) => c.last !== null)
    .sort((x, y) => x.last!.localeCompare(y.last!) || x.order - y.order);
  const never = candidates.filter((c) => c.last === null);

  return [...done, ...never].slice(0, max).map(({ a, last }) => ({
    activityId: a.id,
    lastDone: last,
    daysAgo: last === null ? null : daysBetween(last, today),
  }));
}
