import type { Activity } from "@/db/repos/activities";
import { polarityOf, signedPoints } from "@/domain/activities";
import type { ActivityInput, Polarity } from "@/domain/activities";

/** What the editor holds: the toggle and the stepper's number instead of signed points. */
export type ActivityForm = {
  name: string;
  icon: string;
  polarity: Polarity;
  /** The stepper's number, always positive. */
  magnitude: number;
  categoryId: number | null;
  message: string;
  questions: { id?: number; text: string }[];
};

export const DEFAULT_ICON = "star";
const DEFAULT_MAGNITUDE = 10;

export function emptyForm(): ActivityForm {
  return {
    name: "",
    icon: DEFAULT_ICON,
    polarity: "positive",
    magnitude: DEFAULT_MAGNITUDE,
    categoryId: null,
    message: "",
    questions: [],
  };
}

export function toForm(activity: Activity): ActivityForm {
  return {
    name: activity.name,
    icon: activity.icon,
    polarity: polarityOf(activity.points),
    magnitude: Math.abs(activity.points),
    categoryId: activity.categoryId,
    message: activity.message,
    questions: activity.questions.map((q) => ({ id: q.id, text: q.text })),
  };
}

export function toInput(form: ActivityForm): ActivityInput {
  return {
    name: form.name,
    icon: form.icon,
    points: signedPoints(form.polarity, form.magnitude),
    categoryId: form.categoryId,
    message: form.message,
    questions: form.questions.map((q) => (q.id === undefined ? { text: q.text } : q)),
  };
}
