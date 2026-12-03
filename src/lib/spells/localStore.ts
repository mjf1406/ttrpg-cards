import { isRecord, normalizeBackSettings, normalizeSharedAppearance } from "@/lib/cards/appearance";
import { CLASS_PALETTE_IDS } from "@/lib/cards/classPalettes";
import { loadListPalette, loadMapPalette } from "@/lib/cards/palettes";
import {
  createWorkshopStore,
  type StoredList as StoredListOf,
  type StoredPreset as StoredPresetOf,
  type WorkshopSnapshot as WorkshopSnapshotOf,
} from "@/lib/cards/store";
import {
  defaultAppearance,
  LEVEL_COLORS,
  LEVEL_PALETTE_IDS,
  LEVEL_PALETTES,
  SCHOOL_PALETTE_IDS,
  SCHOOL_PALETTES,
  SPELL_CLASS_PALETTES,
  type CardAppearance,
} from "@/lib/spells/appearance";
import { SPELL_CLASSES, SPELL_SCHOOLS } from "@/lib/spells/types";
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
  const schools = loadMapPalette(
    SPELL_SCHOOLS,
    SCHOOL_PALETTE_IDS,
    SCHOOL_PALETTES,
    value.schoolColors,
    value.schoolPalette,
    value.customSchoolColors,
    base.schoolColors,
  );
  const classes = loadMapPalette(
    SPELL_CLASSES,
    CLASS_PALETTE_IDS,
    SPELL_CLASS_PALETTES,
    value.classColors,
    value.classPalette,
    value.customClassColors,
    base.classColors,
  );
  const levels = loadListPalette(
    LEVEL_PALETTE_IDS,
    LEVEL_PALETTES,
    value.levelColors,
    value.levelPalette,
    value.customLevelColors,
    LEVEL_COLORS,
  );
  return {
    ...base,
    ...value,
    size: shared.size,
    font: shared.font,
    fontSize: shared.fontSize,
    customType: shared.customType,
    scaleTogether: shared.scaleTogether,
    look: shared.look,
    customLook: shared.customLook,
    colorPlace: shared.colorPlace,
    monoColor: shared.monoColor,
    overflow: shared.overflow,
    cardFace: isCardFace(value.cardFace) ? value.cardFace : base.cardFace,
    scrollPrice: isScrollPrice(value.scrollPrice) ? value.scrollPrice : base.scrollPrice,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
    back: normalizeBackSettings(value.back, base.back),
    schoolPalette: schools.palette,
    schoolColors: schools.colors,
    customSchoolColors: schools.customColors,
    classPalette: classes.palette,
    classColors: classes.colors,
    customClassColors: classes.customColors,
    levelPalette: levels.palette,
    levelColors: levels.colors,
    customLevelColors: levels.customColors,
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
