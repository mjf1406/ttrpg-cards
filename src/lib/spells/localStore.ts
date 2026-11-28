import { defaultAppearance, isCardFont, type CardAppearance } from "@/lib/spells/appearance";
import { normalizeSpell } from "@/lib/spells/catalog";
import { normalizePrintPaper, type PrintPaperChoice } from "@/lib/spells/pages";
import type { Spell } from "@/lib/spells/types";
import { STORAGE_KEYS } from "@/lib/storageKeys";

export type StoredList = {
  name: string;
  keys: string[];
  customs: Spell[];
  appearance: CardAppearance;
};

export type StoredPreset = {
  name: string;
  appearance: CardAppearance;
  print: PrintPaperChoice;
};

export type WorkshopSnapshot = {
  keys: string[];
  appearance: CardAppearance;
  lists: StoredList[];
  presets: StoredPreset[];
  customs: Spell[];
  /** Null means the bundled SRD catalogs. */
  catalog: Spell[] | null;
};

const EMPTY: WorkshopSnapshot = {
  keys: [],
  appearance: defaultAppearance(),
  lists: [],
  presets: [],
  customs: [],
  catalog: null,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readSpells(value: unknown): Spell[] {
  if (!Array.isArray(value)) return [];
  const spells: Spell[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const spell = normalizeSpell(entry, "unknown");
    if (spell) spells.push(spell);
  }
  return spells;
}

export function normalizeAppearance(value: unknown): CardAppearance {
  if (!isRecord(value)) return defaultAppearance();
  const base = defaultAppearance();
  return {
    ...base,
    ...value,
    font: isCardFont(value.font) ? value.font : base.font,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
    back: { ...base.back, ...(isRecord(value.back) ? value.back : {}) },
    schoolColors: {
      ...base.schoolColors,
      ...(isRecord(value.schoolColors) ? value.schoolColors : {}),
    },
    classColors: {
      ...base.classColors,
      ...(isRecord(value.classColors) ? value.classColors : {}),
    },
  } as CardAppearance;
}

function readPresets(value: unknown): StoredPreset[] {
  if (!Array.isArray(value)) return [];
  const presets: StoredPreset[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.name !== "string" || !entry.name.trim()) continue;
    presets.push({
      name: entry.name.trim(),
      appearance: normalizeAppearance(entry.appearance),
      print: normalizePrintPaper(entry.print),
    });
  }
  return presets;
}

function readLists(value: unknown): StoredList[] {
  if (!Array.isArray(value)) return [];
  const lists: StoredList[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.name !== "string" || !entry.name.trim()) continue;
    lists.push({
      name: entry.name.trim(),
      keys: Array.isArray(entry.keys)
        ? entry.keys.filter((key): key is string => typeof key === "string")
        : [],
      customs: readSpells(entry.customs),
      appearance: normalizeAppearance(entry.appearance),
    });
  }
  return lists;
}

export function emptyWorkshop(): WorkshopSnapshot {
  return {
    keys: [],
    appearance: defaultAppearance(),
    lists: [],
    presets: [],
    customs: [],
    catalog: null,
  };
}

export function readWorkshop(): WorkshopSnapshot {
  if (typeof localStorage === "undefined") return emptyWorkshop();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.spellWorkshop);
    if (!raw) return emptyWorkshop();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return emptyWorkshop();
    return {
      keys: Array.isArray(parsed.keys)
        ? parsed.keys.filter((key): key is string => typeof key === "string")
        : [],
      appearance: normalizeAppearance(parsed.appearance),
      lists: readLists(parsed.lists),
      presets: readPresets(parsed.presets),
      customs: readSpells(parsed.customs),
      catalog:
        parsed.catalog === null || parsed.catalog === undefined ? null : readSpells(parsed.catalog),
    };
  } catch {
    return emptyWorkshop();
  }
}

export function writeWorkshop(snapshot: WorkshopSnapshot): void {
  localStorage.setItem(STORAGE_KEYS.spellWorkshop, JSON.stringify(snapshot));
}

export const EMPTY_WORKSHOP = EMPTY;
