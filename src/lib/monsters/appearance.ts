import {
  defaultBackSettings,
  defaultSharedAppearance,
  defaultSizeOverrides,
  isRecord,
  normalizeSharedAppearance,
  type SizeOverrides,
} from "@/lib/cards/appearance";
import { mixHex } from "@/lib/cards/contrast";
import { loadMapPalette, type PaletteChoice } from "@/lib/cards/palettes";
import { CREATURE_TYPES, type CreatureType } from "@/lib/monsters/types";

export const MONSTER_COLOR_MODES = ["type", "mono", "greyscale", "bw"] as const;
export type MonsterColorMode = (typeof MONSTER_COLOR_MODES)[number];

export const MONSTER_PALETTE_IDS = ["classic", "vivid", "muted", "print"] as const;
export type MonsterPaletteId = (typeof MONSTER_PALETTE_IDS)[number];

export const DEFAULT_TYPE_COLORS: Record<CreatureType, string> = {
  Aberration: "#5b3d86",
  Beast: "#4f6b2f",
  Celestial: "#8a6a1e",
  Construct: "#4b5563",
  Dragon: "#9a3412",
  Elemental: "#1d5f8a",
  Fey: "#8a3d6b",
  Fiend: "#7a2e2e",
  Giant: "#6b4428",
  Humanoid: "#2f4f86",
  Monstrosity: "#4a5a28",
  Ooze: "#2f5e3a",
  Plant: "#245c38",
  "Swarm of Tiny Beasts": "#5c6b32",
  "Swarm of Tiny Undead": "#4a4458",
  Undead: "#3a4154",
};

const VIVID_TYPES: Record<CreatureType, string> = {
  Aberration: "#6d28d9",
  Beast: "#4d7c0f",
  Celestial: "#ca8a04",
  Construct: "#57534e",
  Dragon: "#c2410c",
  Elemental: "#0369a1",
  Fey: "#be185d",
  Fiend: "#b91c1c",
  Giant: "#92400e",
  Humanoid: "#1d4ed8",
  Monstrosity: "#3f6212",
  Ooze: "#15803d",
  Plant: "#166534",
  "Swarm of Tiny Beasts": "#65a30d",
  "Swarm of Tiny Undead": "#64748b",
  Undead: "#334155",
};

function shiftTypes(colors: Record<CreatureType, string>, toward: string, amount: number) {
  const next = { ...colors };
  for (const creatureType of CREATURE_TYPES)
    next[creatureType] = mixHex(colors[creatureType], toward, amount);
  return next;
}

export const MONSTER_PALETTES: readonly {
  id: MonsterPaletteId;
  colors: Record<CreatureType, string>;
}[] = [
  { id: "classic", colors: DEFAULT_TYPE_COLORS },
  { id: "vivid", colors: VIVID_TYPES },
  { id: "muted", colors: shiftTypes(DEFAULT_TYPE_COLORS, "#6b7280", 0.42) },
  { id: "print", colors: shiftTypes(DEFAULT_TYPE_COLORS, "#1c1917", 0.28) },
];

export type MonsterLayout = SizeOverrides & {
  showName: boolean;
  showCr: boolean;
  showType: boolean;
  showStats: boolean;
  showDescription: boolean;
  footerText: string;
};

export type MonsterAppearance = ReturnType<typeof defaultSharedAppearance> & {
  colorMode: MonsterColorMode;
  typePalette: PaletteChoice<MonsterPaletteId>;
  typeColors: Record<CreatureType, string>;
  customTypeColors: Record<CreatureType, string>;
  layout: MonsterLayout;
};

export function defaultMonsterLayout(): MonsterLayout {
  return {
    showName: true,
    showCr: true,
    showType: true,
    showStats: true,
    showDescription: true,
    footerText: "",
    ...defaultSizeOverrides(),
  };
}

export function defaultMonsterAppearance(): MonsterAppearance {
  return {
    ...defaultSharedAppearance(),
    colorMode: "type",
    typePalette: "classic",
    typeColors: { ...DEFAULT_TYPE_COLORS },
    customTypeColors: { ...DEFAULT_TYPE_COLORS },
    layout: defaultMonsterLayout(),
    back: defaultBackSettings(),
  };
}

function isColorMode(value: unknown): value is MonsterColorMode {
  return (MONSTER_COLOR_MODES as readonly string[]).includes(String(value));
}

export function normalizeMonsterAppearance(value: unknown): MonsterAppearance {
  const base = defaultMonsterAppearance();
  const shared = normalizeSharedAppearance(value, base);
  if (!isRecord(value)) {
    return {
      ...base,
      ...shared,
      layout: base.layout,
      typePalette: base.typePalette,
      typeColors: base.typeColors,
      customTypeColors: base.customTypeColors,
      colorMode: base.colorMode,
    };
  }
  const loaded = loadMapPalette(
    CREATURE_TYPES,
    MONSTER_PALETTE_IDS,
    MONSTER_PALETTES,
    value.typeColors,
    value.typePalette,
    value.customTypeColors,
    base.typeColors,
  );
  return {
    ...base,
    ...shared,
    colorMode: isColorMode(value.colorMode) ? value.colorMode : base.colorMode,
    typePalette: loaded.palette,
    typeColors: loaded.colors,
    customTypeColors: loaded.customColors,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
  };
}
