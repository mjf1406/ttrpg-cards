import { mixHex } from "@/lib/cards/contrast";
import { CLASS_PALETTES, pickClassColors, type ClassPaletteId } from "@/lib/cards/classPalettes";
import type { PaletteChoice } from "@/lib/cards/palettes";
import type { SpellClassName, SpellSchool } from "@/lib/spells/types";
import { SPELL_CLASSES, SPELL_SCHOOLS } from "@/lib/spells/types";

export {
  BACK_FONTS,
  CARD_FONTS,
  CARD_FONT_STACK,
  CARD_SIZE_IDS,
  CARD_SIZES,
  FONT_PRESETS,
  FONT_SIZE_IDS,
  ORNAMENTS,
  OVERFLOW_MODES,
  defaultBackSettings,
  defaultSharedAppearance,
  defaultSizeOverrides,
  isCardFont,
  isCardSize,
  isFontSize,
  isOverflowMode,
  metricsFor,
  ornamentGlyph,
  resetSizeOverrides,
  type BackFontId,
  type CardBackSettings,
  type CardFontId,
  type CardSizeId,
  type CardSizeSpec,
  type FontMetrics,
  type FontSizeId,
  type OrnamentId,
  type OverflowMode,
  type SharedAppearance,
  type SizeOverrides,
} from "@/lib/cards/appearance";

import {
  defaultBackSettings,
  defaultSharedAppearance,
  defaultSizeOverrides,
} from "@/lib/cards/appearance";
import type { CardFaceMode, ScrollPriceMode } from "@/lib/spells/scrollPrice";

export const COLOR_MODES = ["school", "level", "class", "mono", "greyscale", "bw"] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

export const SCHOOL_PALETTE_IDS = [
  "classic",
  "jewel",
  "muted",
  "vivid",
  "print",
  "colorblind",
] as const;
export type SchoolPaletteId = (typeof SCHOOL_PALETTE_IDS)[number];

export const LEVEL_PALETTE_IDS = ["classic", "heat", "cool"] as const;
export type LevelPaletteId = (typeof LEVEL_PALETTE_IDS)[number];

export type { ClassPaletteId };

export const TAG_POSITIONS = ["own", "inline", "right"] as const;
export type TagPosition = (typeof TAG_POSITIONS)[number];

export const DEFAULT_SCHOOL_COLORS: Record<SpellSchool, string> = {
  Abjuration: "#3d6cb5",
  Conjuration: "#c4a035",
  Divination: "#4f8fbf",
  Enchantment: "#b85c93",
  Evocation: "#c44732",
  Illusion: "#7b5aa8",
  Necromancy: "#3e6b52",
  Transmutation: "#c4782b",
};

const JEWEL_SCHOOLS: Record<SpellSchool, string> = {
  Abjuration: "#0f52ba",
  Conjuration: "#d4a017",
  Divination: "#1a9b8e",
  Enchantment: "#c45c86",
  Evocation: "#9b1b30",
  Illusion: "#9966cc",
  Necromancy: "#047857",
  Transmutation: "#d97706",
};

const VIVID_SCHOOLS: Record<SpellSchool, string> = {
  Abjuration: "#1d4ed8",
  Conjuration: "#eab308",
  Divination: "#0284c7",
  Enchantment: "#db2777",
  Evocation: "#dc2626",
  Illusion: "#7c3aed",
  Necromancy: "#059669",
  Transmutation: "#ea580c",
};

/** Bang Wong, Nature Methods 2011. Eight colors that stay distinct for common color blindness. */
const COLORBLIND_SCHOOLS: Record<SpellSchool, string> = {
  Abjuration: "#0072b2",
  Conjuration: "#e69f00",
  Divination: "#56b4e9",
  Enchantment: "#cc79a7",
  Evocation: "#d55e00",
  Illusion: "#f0e442",
  Necromancy: "#009e73",
  Transmutation: "#000000",
};

function shiftSchools(colors: Record<SpellSchool, string>, toward: string, amount: number) {
  const next = { ...colors };
  for (const school of SPELL_SCHOOLS) next[school] = mixHex(colors[school], toward, amount);
  return next;
}

export const SCHOOL_PALETTES: readonly {
  id: SchoolPaletteId;
  colors: Record<SpellSchool, string>;
}[] = [
  { id: "classic", colors: DEFAULT_SCHOOL_COLORS },
  { id: "jewel", colors: JEWEL_SCHOOLS },
  { id: "muted", colors: shiftSchools(DEFAULT_SCHOOL_COLORS, "#6b7280", 0.42) },
  { id: "vivid", colors: VIVID_SCHOOLS },
  { id: "print", colors: shiftSchools(DEFAULT_SCHOOL_COLORS, "#1c1917", 0.28) },
  { id: "colorblind", colors: COLORBLIND_SCHOOLS },
];

export const DEFAULT_CLASS_COLORS: Record<SpellClassName, string> = pickClassColors(
  CLASS_PALETTES[0].colors,
  SPELL_CLASSES,
);

export const SPELL_CLASS_PALETTES: readonly {
  id: ClassPaletteId;
  colors: Record<SpellClassName, string>;
}[] = CLASS_PALETTES.map((preset) => ({
  id: preset.id,
  colors: pickClassColors(preset.colors, SPELL_CLASSES),
}));

export const LEVEL_COLORS = [
  "#6b7280",
  "#4f8fbf",
  "#3f7a45",
  "#c4a035",
  "#c4782b",
  "#c44732",
  "#b85c93",
  "#7b5aa8",
  "#3d6cb5",
  "#1f2937",
] as const;

const HEAT_LEVELS = [
  "#6b7280",
  "#fde68a",
  "#fbbf24",
  "#f59e0b",
  "#f97316",
  "#ea580c",
  "#dc2626",
  "#b91c1c",
  "#7f1d1d",
  "#1c1917",
] as const;

const COOL_LEVELS = [
  "#e2e8f0",
  "#bae6fd",
  "#7dd3fc",
  "#38bdf8",
  "#0ea5e9",
  "#0284c7",
  "#0369a1",
  "#075985",
  "#1e3a8a",
  "#1e1b4b",
] as const;

export const LEVEL_PALETTES: readonly { id: LevelPaletteId; colors: readonly string[] }[] = [
  { id: "classic", colors: LEVEL_COLORS },
  { id: "heat", colors: HEAT_LEVELS },
  { id: "cool", colors: COOL_LEVELS },
];

export type CardLayout = {
  showName: boolean;
  showLevel: boolean;
  showSchool: boolean;
  tagPosition: TagPosition;
  showStats: boolean;
  showDescription: boolean;
  showHigher: boolean;
  lineHeight: number | null;
  footerText: string;
  showClasses: boolean;
  showSource: boolean;
  namePt: number | null;
  schoolPt: number | null;
  statsPt: number | null;
  bodyPt: number | null;
  higherPt: number | null;
  footerPt: number | null;
};

export type CardAppearance = {
  size: import("@/lib/cards/appearance").CardSizeId;
  font: import("@/lib/cards/appearance").CardFontId;
  fontSize: import("@/lib/cards/appearance").FontSizeId;
  customType: import("@/lib/cards/appearance").FontMetrics;
  scaleTogether: boolean;
  look: import("@/lib/cards/looks").CardLookId;
  customLook: import("@/lib/cards/looks").CustomLook;
  colorPlace: import("@/lib/cards/looks").ColorPlace;
  cardFace: CardFaceMode;
  scrollPrice: ScrollPriceMode;
  colorMode: ColorMode;
  classColor: SpellClassName | "";
  monoColor: string;
  schoolPalette: PaletteChoice<SchoolPaletteId>;
  schoolColors: Record<SpellSchool, string>;
  customSchoolColors: Record<SpellSchool, string>;
  classPalette: PaletteChoice<ClassPaletteId>;
  classColors: Record<SpellClassName, string>;
  customClassColors: Record<SpellClassName, string>;
  levelPalette: PaletteChoice<LevelPaletteId>;
  levelColors: string[];
  customLevelColors: string[];
  overflow: import("@/lib/cards/appearance").OverflowMode;
  layout: CardLayout;
  back: import("@/lib/cards/appearance").CardBackSettings;
};

export function defaultLayout(): CardLayout {
  return {
    showName: true,
    showLevel: true,
    showSchool: true,
    tagPosition: "right",
    showStats: true,
    showDescription: true,
    showHigher: true,
    footerText: "",
    showClasses: true,
    showSource: true,
    ...defaultSizeOverrides(),
  };
}

export function defaultAppearance(): CardAppearance {
  const shared = defaultSharedAppearance();
  return {
    size: "poker",
    font: shared.font,
    fontSize: shared.fontSize,
    customType: shared.customType,
    scaleTogether: shared.scaleTogether,
    look: shared.look,
    customLook: shared.customLook,
    colorPlace: shared.colorPlace,
    cardFace: "spell",
    scrollPrice: "raw",
    colorMode: "school",
    classColor: "",
    monoColor: "#1f2937",
    schoolPalette: "classic",
    schoolColors: { ...DEFAULT_SCHOOL_COLORS },
    customSchoolColors: { ...DEFAULT_SCHOOL_COLORS },
    classPalette: "classic",
    classColors: { ...DEFAULT_CLASS_COLORS },
    customClassColors: { ...DEFAULT_CLASS_COLORS },
    levelPalette: "classic",
    levelColors: [...LEVEL_COLORS],
    customLevelColors: [...LEVEL_COLORS],
    overflow: "split",
    layout: defaultLayout(),
    back: defaultBackSettings(),
  };
}

export function resetLayoutSizes(appearance: CardAppearance): CardAppearance {
  return {
    ...appearance,
    layout: {
      ...appearance.layout,
      ...defaultSizeOverrides(),
    },
  };
}

export function isSchool(value: string): value is SpellSchool {
  return (SPELL_SCHOOLS as readonly string[]).includes(value);
}

export function isClassName(value: string): value is SpellClassName {
  return (SPELL_CLASSES as readonly string[]).includes(value);
}
