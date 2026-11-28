import { isRecord } from "@/lib/cards/appearance";
import {
  createWorkshopStore,
  type StoredList as StoredListOf,
  type StoredPreset as StoredPresetOf,
  type WorkshopSnapshot as WorkshopSnapshotOf,
} from "@/lib/cards/store";
import { defaultAppearance, isCardFont, type CardAppearance } from "@/lib/spells/appearance";
import { normalizeSpell } from "@/lib/spells/catalog";
import type { Spell } from "@/lib/spells/types";
import { STORAGE_KEYS } from "@/lib/storageKeys";

export type StoredList = StoredListOf<Spell, CardAppearance>;
export type StoredPreset = StoredPresetOf<CardAppearance>;
export type WorkshopSnapshot = WorkshopSnapshotOf<Spell, CardAppearance>;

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

const store = createWorkshopStore<Spell, CardAppearance>({
  storageKey: STORAGE_KEYS.spellWorkshop,
  emptyAppearance: defaultAppearance,
  normalizeAppearance,
  readItems: readSpells,
});

export function emptyWorkshop(): WorkshopSnapshot {
  return store.empty();
}

export function readWorkshop(): WorkshopSnapshot {
  return store.read();
}

export function writeWorkshop(snapshot: WorkshopSnapshot): void {
  store.write(snapshot);
}

export const EMPTY_WORKSHOP = store.empty();
