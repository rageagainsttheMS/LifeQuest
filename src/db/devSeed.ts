import { addDays, toDay } from "@/domain/dates";
import type { ActivityInput } from "@/domain/activities";
import { getActivity, saveActivity } from "./repos/activities";
import { saveCheckIn } from "./repos/checkIns";
import { createQuest, listOpenQuests, saveSteps } from "./repos/quests";
import type { Db } from "./types";

/** A small, repeatable pseudo-random sequence, so a seeded year is the same every time. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const ACTIVITIES: [string, number, string[]][] = [
  ["Went for a run", 30, ["Did you run 5 km or more?", "Did you stretch afterwards?"]],
  ["Meditated", 15, ["Ten minutes or more?"]],
  ["Cooked at home", 20, []],
  ["Read a book", 15, ["Thirty pages or more?"]],
  ["Called a friend", 20, []],
  ["Went to the gym", 30, ["Did legs?", "Did a warm-up?"]],
  ["In bed by 11", 15, []],
  ["Walked 10k steps", 20, []],
  ["Doomscrolled past midnight", -20, ["Was it after 1 am?"]],
  ["Skipped lunch", -10, []],
  ["Takeaway again", -15, []],
  ["Snoozed the alarm", -10, []],
];

/**
 * Developer only: fills an empty database with a year of plausible use (12 activities, a check-in
 * on about 9 days in 10, follow-up answers and a few quests worked through), to check speed with
 * real-sized data (BUILD_PLAN 9.3). Refuses if there are already check-ins.
 */
export async function seedYear(db: Db, now: Date, days = 365): Promise<void> {
  const existing = await db.get("SELECT 1 FROM check_ins LIMIT 1");
  if (existing) throw new Error("There are already check-ins; seed only an empty install");
  const next = random(42);
  const stamp = now.toISOString();

  const activities = [];
  for (const [name, points, questions] of ACTIVITIES) {
    const input: ActivityInput = {
      name,
      icon: "star",
      points,
      categoryId: null,
      message: "",
      questions: questions.map((text) => ({ text })),
    };
    const id = await saveActivity(db, input, stamp);
    activities.push((await getActivity(db, id))!);
  }
  for (const [i, name] of [
    "Book the dentist",
    "Sort the tax return",
    "Clean the garage",
  ].entries()) {
    const id = await createQuest(db, { name, baseReward: 60 + i * 20, deadline: null }, now);
    await saveSteps(db, id, [{ text: "Start" }, { text: "Middle" }, { text: "Finish" }]);
  }

  const today = toDay(now);
  for (let back = days - 1; back >= 1; back--) {
    if (next() < 0.1) continue; // a missed day now and then
    const day = addDays(today, -back);
    const picked = activities.filter((a) => next() < (a.points > 0 ? 0.45 : 0.2));
    const open = back % 9 === 0 ? (await listOpenQuests(db)).slice(0, 1) : [];
    await saveCheckIn(
      db,
      picked.length === 0
        ? { day, kind: "nothing_notable", entries: [], quests: [] }
        : {
            day,
            kind: "activities",
            entries: picked.map((a) => ({
              activityId: a.id,
              answers: a.questions.map((q) => ({ questionId: q.id, answer: next() < 0.6 })),
            })),
            quests: open.map((q) => ({ questId: q.id, result: "step" as const })),
          },
      new Date(now.getTime() - back * 86_400_000),
    );
  }
}
