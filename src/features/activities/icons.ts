import type Feather from "@expo/vector-icons/Feather";
import type { ComponentProps } from "react";

export type IconName = ComponentProps<typeof Feather>["name"];

/** The icon picker's choices: Feather line icons, matching the designs. */
export const ACTIVITY_ICONS: IconName[] = [
  "star",
  "heart",
  "activity",
  "sun",
  "moon",
  "book-open",
  "coffee",
  "droplet",
  "music",
  "headphones",
  "feather",
  "wind",
  "zap",
  "smile",
  "users",
  "phone",
  "smartphone",
  "tv",
  "monitor",
  "briefcase",
  "edit-3",
  "home",
  "shopping-cart",
  "dollar-sign",
  "map",
  "compass",
  "camera",
  "film",
  "gift",
  "tool",
  "clock",
  "target",
];

/** A stored icon name the app no longer knows falls back to a star. */
export function iconOrDefault(name: string): IconName {
  return (ACTIVITY_ICONS as string[]).includes(name) ? (name as IconName) : "star";
}
