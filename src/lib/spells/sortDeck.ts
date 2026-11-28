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
  const known: string[] = [];
  const missing: string[] = [];
  for (const key of keys) {
    if (byKey.has(key)) known.push(key);
    else missing.push(key);
  }
  const text = (left: string, right: string) =>
    left.localeCompare(right, locale, { numeric: true, sensitivity: "base" });
  const descending = mode.endsWith("-desc");
  known.sort((leftKey, rightKey) => {
    const left = byKey.get(leftKey);
    const right = byKey.get(rightKey);
    if (!left || !right) return 0;
    const primary = mode.startsWith("level")
      ? left.level - right.level
      : mode.startsWith("name")
        ? text(left.name, right.name)
        : text(schoolName(left.school), schoolName(right.school));
    if (primary !== 0) return descending ? -primary : primary;
    const byName = text(left.name, right.name);
    if (byName !== 0) return byName;
    return left.level - right.level;
  });
  return [...known, ...missing];
}
