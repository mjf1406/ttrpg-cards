import {
  defaultBackSettings,
  defaultSharedAppearance,
  defaultSizeOverrides,
  isRecord,
  normalizeSharedAppearance,
  type SizeOverrides,
} from "@/lib/cards/appearance";
import { CREATURE_TYPES, type CreatureType } from "@/lib/monsters/types";

export const MONSTER_COLOR_MODES = ["type", "mono", "greyscale", "bw"] as const;
export type MonsterColorMode = (typeof MONSTER_COLOR_MODES)[number];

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
  typeColors: Record<CreatureType, string>;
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
    typeColors: { ...DEFAULT_TYPE_COLORS },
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
      typeColors: base.typeColors,
      colorMode: base.colorMode,
    };
  }
  const colors = { ...base.typeColors };
  if (isRecord(value.typeColors)) {
    for (const creatureType of CREATURE_TYPES) {
      const next = value.typeColors[creatureType];
      if (typeof next === "string") colors[creatureType] = next;
    }
  }
  return {
    ...base,
    ...shared,
    colorMode: isColorMode(value.colorMode) ? value.colorMode : base.colorMode,
    typeColors: colors,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
  };
}
