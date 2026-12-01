import { isRecord, normalizeBackSettings, normalizeSharedAppearance } from "@/lib/cards/appearance";
import {
  createWorkshopStore,
  type StoredList as StoredListOf,
  type StoredPreset as StoredPresetOf,
  type WorkshopSnapshot as WorkshopSnapshotOf,
} from "@/lib/cards/store";
import { defaultAppearance, type CardAppearance } from "@/lib/spells/appearance";
import { isCardFace, isScrollPrice } from "@/lib/spells/scrollPrice";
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
  const shared = normalizeSharedAppearance(value, base);
  return {
    ...base,
    ...value,
    size: shared.size,
    font: shared.font,
    fontSize: shared.fontSize,
    customType: shared.customType,
    scaleTogether: shared.scaleTogether,
    monoColor: shared.monoColor,
    overflow: shared.overflow,
    cardFace: isCardFace(value.cardFace) ? value.cardFace : base.cardFace,
    scrollPrice: isScrollPrice(value.scrollPrice) ? value.scrollPrice : base.scrollPrice,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
    back: normalizeBackSettings(value.back, base.back),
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
