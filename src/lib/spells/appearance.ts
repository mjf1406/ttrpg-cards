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

export const DEFAULT_CLASS_COLORS: Record<SpellClassName, string> = {
  Artificer: "#7a5b3a",
  Bard: "#b84d7a",
  Cleric: "#d4c07a",
  Druid: "#3f7a45",
  Paladin: "#c9a24a",
  Ranger: "#4d7a3a",
  Sorcerer: "#b84545",
  Warlock: "#6a3d78",
  Wizard: "#3a5f99",
};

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
  cardFace: CardFaceMode;
  scrollPrice: ScrollPriceMode;
  colorMode: ColorMode;
  classColor: SpellClassName | "";
  monoColor: string;
  schoolColors: Record<SpellSchool, string>;
  classColors: Record<SpellClassName, string>;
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
    cardFace: "spell",
    scrollPrice: "raw",
    colorMode: "school",
    classColor: "",
    monoColor: "#1f2937",
    schoolColors: { ...DEFAULT_SCHOOL_COLORS },
    classColors: { ...DEFAULT_CLASS_COLORS },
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
