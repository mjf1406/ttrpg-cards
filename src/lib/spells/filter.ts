import { isRecord } from "@/lib/cards/appearance";
import { storedChoice, storedText } from "@/lib/cards/storedFilters";
import { SPELL_CLASSES, SPELL_SCHOOLS, type Spell } from "@/lib/spells/types";

export type SpellFilters = {
  query: string;
  className: string;
  subclass: string;
  levels: number[];
  school: string;
  edition: "" | "2024";
  source: string;
};

export const ALL_SPELL_LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export function defaultFilters(): SpellFilters {
  return {
    query: "",
    className: "",
    subclass: "",
    levels: [...ALL_SPELL_LEVELS],
    school: "",
    edition: "2024",
    source: "SRD 5.2.1",
  };
}

function readLevels(value: unknown): number[] | null {
  if (!Array.isArray(value)) return null;
  const levels: number[] = [];
  for (const level of value) {
    if (typeof level !== "number" || !Number.isInteger(level)) continue;
    if (!ALL_SPELL_LEVELS.includes(level as (typeof ALL_SPELL_LEVELS)[number])) continue;
    if (!levels.includes(level)) levels.push(level);
  }
  levels.sort((a, b) => a - b);
  return levels;
}

/** Saved browse filters. A stored 2014 edition becomes 2024. */
export function normalizeSpellFilters(value: unknown): SpellFilters | null {
  if (!isRecord(value)) return null;
  const defaults = defaultFilters();
  const edition = value.edition === "" || value.edition === "2024" ? value.edition : "2024";
  const source =
    typeof value.source === "string"
      ? value.source === "SRD"
        ? defaults.source
        : value.source
      : defaults.source;
  return {
    query: storedText(value.query),
    className: storedChoice(value.className, SPELL_CLASSES),
    subclass: storedText(value.subclass),
    levels: readLevels(value.levels) ?? defaults.levels,
    school: storedChoice(value.school, SPELL_SCHOOLS),
    edition,
    source,
  };
}

/**
 * Level chips start with every level on. The first click should keep only the
 * level that was clicked. Later clicks add or remove one level at a time.
 * `proposed` is the toggle group's next value.
 */
export function nextLevelFilter(
  previous: readonly number[],
  proposed: readonly number[],
): number[] {
  const prev = new Set(previous);
  const allOn = ALL_SPELL_LEVELS.every((level) => prev.has(level));
  if (allOn) {
    const removed = ALL_SPELL_LEVELS.filter((level) => !proposed.includes(level));
    if (removed.length === 1) return [removed[0]];
  }
  return [...new Set(proposed)].sort((a, b) => a - b);
}

export function spellMatches(spell: Spell, filters: SpellFilters): boolean {
  const query = filters.query.trim().toLowerCase();
  if (query && !spell.name.toLowerCase().includes(query)) return false;
  if (filters.className && !spell.classes.includes(filters.className)) return false;
  if (filters.subclass && !spell.subclasses.includes(filters.subclass)) return false;
  if (filters.levels.length > 0 && !filters.levels.includes(spell.level)) return false;
  if (filters.levels.length === 0) return false;
  if (filters.school && spell.school !== filters.school) return false;
  if (filters.edition && spell.edition !== filters.edition) return false;
  if (filters.source && spell.source !== filters.source) return false;
  return true;
}

export function filterSpells(spells: readonly Spell[], filters: SpellFilters): Spell[] {
  return spells.filter((spell) => spellMatches(spell, filters));
}

export function subclassOptions(spells: readonly Spell[], className: string): string[] {
  if (!className) return [];
  const prefix = `${className}: `;
  const names = new Set<string>();
  for (const spell of spells) {
    for (const subclass of spell.subclasses) {
      if (subclass.startsWith(prefix)) names.add(subclass);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

export function sourceOptions(
  spells: readonly Spell[],
  edition: SpellFilters["edition"],
): string[] {
  const names = new Set<string>();
  for (const spell of spells) {
    if (edition && spell.edition !== edition) continue;
    if (spell.source) names.add(spell.source);
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}
