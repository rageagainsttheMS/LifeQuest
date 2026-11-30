import { router, useGlobalSearchParams } from "expo-router";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { LoadFailed, Loading } from "@/components/LoadState";
import { Screen } from "@/components/Screen";
import type { Activity, Category } from "@/db/repos/activities";
import type { SaveCheckInResult } from "@/db/repos/checkIns";
import type { QuestSummary } from "@/db/repos/quests";
import { toDay } from "@/domain/dates";
import type { Day } from "@/domain/dates";
import { questsToAsk } from "@/domain/quests";
import { useActivities, useCategories } from "@/features/activities/useActivities";
import { useSettings } from "@/features/settings/useSettings";
import { checkInFormSchema, emptyCheckIn, fromSaved, tick } from "./form";
import type { CheckInForm } from "./form";
import {
  useCheckInDraft,
  useDraftWriter,
  useOpenQuests,
  useQuestsAnswered,
  useSavedCheckIn,
} from "./useCheckInData";

type CheckIn = {
  day: Day;
  /** True when today's check-in was already saved and this is an edit. */
  editing: boolean;
  form: CheckInForm;
  setForm: (update: (form: CheckInForm) => CheckInForm) => void;
  /** Active activities, plus archived ones already in today's check-in. */
  activities: Activity[];
  categories: Category[];
  /** Tonight's quests, fixed when the check-in opens. */
  quests: QuestSummary[];
  /** Set after saving, for the summary screen. */
  result: SaveCheckInResult | null;
  setResult: (result: SaveCheckInResult) => void;
  /** An activity to open the popup for at once (from a Home suggestion), or null. */
  openOnStart: number | null;
  /** Forget `openOnStart` once used, so coming back to step 1 doesn't reopen it. */
  clearOpenOnStart: () => void;
};

const Context = createContext<CheckIn | null>(null);

/**
 * Holds one check-in from open to summary. It starts from the draft (if it's for today), else
 * today's saved check-in, else empty, and writes a draft after every change, so closing the app
 * part-way loses nothing until midnight.
 */
export function CheckInProvider({ children }: { children: ReactNode }) {
  // The day is fixed when the check-in opens, so finishing after midnight still saves that day.
  const [day] = useState(() => toDay(new Date()));
  const activities = useActivities();
  const categories = useCategories();
  const saved = useSavedCheckIn(day);
  const draft = useCheckInDraft();
  const openQuests = useOpenQuests();
  const answered = useQuestsAnswered(day);
  const settings = useSettings();
  const writeDraft = useDraftWriter();

  const [form, setFormState] = useState<CheckInForm | null>(null);
  const [questIds, setQuestIds] = useState<number[]>([]);
  const [result, setResult] = useState<SaveCheckInResult | null>(null);
  const [openOnStart, setOpenOnStart] = useState<number | null>(null);
  const params = useGlobalSearchParams<{ tick?: string }>();

  const ready =
    activities.data &&
    categories.data &&
    saved.isSuccess &&
    draft.isSuccess &&
    openQuests.data &&
    answered.data &&
    settings.data;

  // Start once everything has loaded (React's "adjust state during render" pattern).
  if (ready && form === null) {
    const fromDraft =
      draft.data?.day === day ? checkInFormSchema.safeParse(draft.data.value) : null;
    let start = fromDraft?.success
      ? fromDraft.data
      : saved.data
        ? fromSaved(saved.data)
        : emptyCheckIn();
    // Opened from a suggestion on Home: tick it and open its popup straight away.
    const suggested = activities.data!.find((a) => a.id === Number(params.tick) && !a.archived);
    if (suggested) {
      start = tick(start, suggested.id);
      setOpenOnStart(suggested.id);
    }
    setFormState(start);
    const alreadyAnswered = new Set(answered.data);
    setQuestIds(
      questsToAsk(
        openQuests.data!.filter((q) => !alreadyAnswered.has(q.id)),
        settings.data!.questsPerNight,
      ).map((q) => q.id),
    );
  }

  // Keep the draft in step with every change.
  useEffect(() => {
    if (form && !result) void writeDraft(day, form);
  }, [day, form, result, writeDraft]);

  const queries = [activities, categories, saved, draft, openQuests, answered, settings];
  if (queries.some((q) => q.isError)) {
    return (
      <Screen>
        <LoadFailed
          onRetry={() => queries.forEach((q) => void q.refetch())}
          onClose={() => router.back()}
        />
      </Screen>
    );
  }
  if (!ready || form === null) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }

  const ticked = new Set(form.entries.map((e) => e.activityId));
  const value: CheckIn = {
    day,
    editing: saved.data !== null,
    form,
    setForm: (update) => setFormState((current) => (current ? update(current) : current)),
    activities: activities.data!.filter((a) => !a.archived || ticked.has(a.id)),
    categories: categories.data!,
    quests: questIds.flatMap((id) => openQuests.data!.find((q) => q.id === id) ?? []),
    result,
    setResult,
    openOnStart,
    clearOpenOnStart: () => setOpenOnStart(null),
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useCheckIn(): CheckIn {
  const value = useContext(Context);
  if (!value) throw new Error("useCheckIn must be used inside CheckInProvider");
  return value;
}
