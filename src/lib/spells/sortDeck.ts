import { compareText, sortKnownKeys } from "@/lib/cards/sort";
import type { Spell } from "@/lib/spells/types";

export const DECK_SORTS = [
  "level-asc",
  "level-desc",
  "name-asc",
  "name-desc",
  "school-asc",
  "school-desc",
] as const;

export type DeckSort = (typeof DECK_SORTS)[number];

export function sortDeckKeys(
  keys: readonly string[],
  byKey: ReadonlyMap<string, Spell>,
  mode: DeckSort,
  schoolName: (school: string) => string,
  locale: string,
): string[] {
  const descending = mode.endsWith("-desc");
  return sortKnownKeys(keys, byKey, (left, right) => {
    const primary = mode.startsWith("level")
      ? left.level - right.level
      : mode.startsWith("name")
        ? compareText(left.name, right.name, locale)
        : compareText(schoolName(left.school), schoolName(right.school), locale);
    if (primary !== 0) return descending ? -primary : primary;
    const byName = compareText(left.name, right.name, locale);
    if (byName !== 0) return byName;
    return left.level - right.level;
  });
}
