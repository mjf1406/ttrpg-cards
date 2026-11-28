import type { SpellClassName, SpellSchool } from "@/lib/spells/types";
import { SPELL_CLASSES, SPELL_SCHOOLS } from "@/lib/spells/types";

export const CARD_SIZE_IDS = [
  "poker",
  "bridge",
  "max6",
  "max6w",
  "tarot",
  "a7",
  "index",
  "max4",
  "large",
] as const;

export type CardSizeId = (typeof CARD_SIZE_IDS)[number];

export type CardSizeSpec = {
  id: CardSizeId;
  widthIn: number;
  heightIn: number;
  cols: number;
  rows: number;
};

export const CARD_SIZES: Record<CardSizeId, CardSizeSpec> = {
  poker: { id: "poker", widthIn: 2.5, heightIn: 3.5, cols: 3, rows: 3 },
  bridge: { id: "bridge", widthIn: 2.25, heightIn: 3.5, cols: 3, rows: 3 },
  max6: { id: "max6", widthIn: 2.6, heightIn: 5.25, cols: 3, rows: 2 },
  max6w: { id: "max6w", widthIn: 4, heightIn: 3.4, cols: 2, rows: 3 },
  tarot: { id: "tarot", widthIn: 2.75, heightIn: 4.75, cols: 2, rows: 2 },
  a7: { id: "a7", widthIn: 2.9, heightIn: 4.1, cols: 2, rows: 2 },
  index: { id: "index", widthIn: 3, heightIn: 5, cols: 2, rows: 2 },
  max4: { id: "max4", widthIn: 4, heightIn: 5.25, cols: 2, rows: 2 },
  large: { id: "large", widthIn: 4, heightIn: 6, cols: 2, rows: 1 },
};

export const FONT_SIZE_IDS = ["small", "medium", "large"] as const;
export type FontSizeId = (typeof FONT_SIZE_IDS)[number];

export const CARD_FONTS = ["serif", "atkinson", "lexend", "opendyslexic"] as const;
export type CardFontId = (typeof CARD_FONTS)[number];

export const CARD_FONT_STACK: Record<CardFontId, string> = {
  serif: '"Iowan Old Style", Palatino, "Palatino Linotype", Georgia, serif',
  atkinson: '"Atkinson Hyperlegible", sans-serif',
  lexend: '"Lexend", sans-serif',
  opendyslexic: '"OpenDyslexic", sans-serif',
};

export function isCardFont(value: unknown): value is CardFontId {
  return typeof value === "string" && (CARD_FONTS as readonly string[]).includes(value);
}

export type FontMetrics = {
  namePt: number;
  schoolPt: number;
  statsPt: number;
  bodyPt: number;
  higherPt: number;
  footerPt: number;
  lineHeight: number;
};

export const FONT_PRESETS: Record<FontSizeId, FontMetrics> = {
  small: {
    namePt: 9,
    schoolPt: 6.5,
    statsPt: 6.5,
    bodyPt: 6.5,
    higherPt: 6,
    footerPt: 5.5,
    lineHeight: 1.15,
  },
  medium: {
    namePt: 11,
    schoolPt: 7.5,
    statsPt: 7.5,
    bodyPt: 8,
    higherPt: 7,
    footerPt: 6.5,
    lineHeight: 1.2,
  },
  large: {
    namePt: 13,
    schoolPt: 9,
    statsPt: 9,
    bodyPt: 10,
    higherPt: 9,
    footerPt: 7.5,
    lineHeight: 1.28,
  },
};

export const COLOR_MODES = ["school", "level", "class", "mono", "greyscale", "bw"] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

export const OVERFLOW_MODES = ["truncate", "split"] as const;
export type OverflowMode = (typeof OVERFLOW_MODES)[number];

export const TAG_POSITIONS = ["own", "inline", "right"] as const;
export type TagPosition = (typeof TAG_POSITIONS)[number];

export const ORNAMENTS = [
  "star",
  "fleur",
  "swords",
  "arcane",
  "diamond",
  "hedera",
  "custom",
  "none",
] as const;
export type OrnamentId = (typeof ORNAMENTS)[number];

export const BACK_FONTS = [
  "serif",
  "Cinzel",
  "MedievalSharp",
  "Uncial Antiqua",
  "Almendra",
  "Grenze Gotisch",
  "Pirata One",
  "Yusei Magic",
] as const;

export type BackFontId = (typeof BACK_FONTS)[number];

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

export type CardBackSettings = {
  enabled: boolean;
  showName: boolean;
  showInfo: boolean;
  showClass: boolean;
  ornament: OrnamentId;
  customOrnament: string;
  font: BackFontId;
  bold: boolean;
  italic: boolean;
  ornamentSize: number;
  flip: "long" | "short";
  offsetIn: number;
};

export type CardAppearance = {
  size: CardSizeId;
  font: CardFontId;
  fontSize: FontSizeId;
  colorMode: ColorMode;
  classColor: SpellClassName | "";
  monoColor: string;
  schoolColors: Record<SpellSchool, string>;
  classColors: Record<SpellClassName, string>;
  overflow: OverflowMode;
  layout: CardLayout;
  back: CardBackSettings;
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
    lineHeight: null,
    footerText: "",
    showClasses: true,
    showSource: true,
    namePt: null,
    schoolPt: null,
    statsPt: null,
    bodyPt: null,
    higherPt: null,
    footerPt: null,
  };
}

export function defaultAppearance(): CardAppearance {
  return {
    size: "poker",
    font: "serif",
    fontSize: "medium",
    colorMode: "school",
    classColor: "",
    monoColor: "#1f2937",
    schoolColors: { ...DEFAULT_SCHOOL_COLORS },
    classColors: { ...DEFAULT_CLASS_COLORS },
    overflow: "split",
    layout: defaultLayout(),
    back: {
      enabled: false,
      showName: true,
      showInfo: true,
      showClass: false,
      ornament: "star",
      customOrnament: "✦",
      font: "Cinzel",
      bold: false,
      italic: false,
      ornamentSize: 28,
      flip: "long",
      offsetIn: 0,
    },
  };
}

export function metricsFor(appearance: CardAppearance): FontMetrics {
  const preset = FONT_PRESETS[appearance.fontSize];
  const layout = appearance.layout;
  return {
    namePt: layout.namePt ?? preset.namePt,
    schoolPt: layout.schoolPt ?? preset.schoolPt,
    statsPt: layout.statsPt ?? preset.statsPt,
    bodyPt: layout.bodyPt ?? preset.bodyPt,
    higherPt: layout.higherPt ?? preset.higherPt,
    footerPt: layout.footerPt ?? preset.footerPt,
    lineHeight: layout.lineHeight ?? preset.lineHeight,
  };
}

export function resetLayoutSizes(appearance: CardAppearance): CardAppearance {
  return {
    ...appearance,
    layout: {
      ...appearance.layout,
      namePt: null,
      schoolPt: null,
      statsPt: null,
      bodyPt: null,
      higherPt: null,
      footerPt: null,
      lineHeight: null,
    },
  };
}

export function isSchool(value: string): value is SpellSchool {
  return (SPELL_SCHOOLS as readonly string[]).includes(value);
}

export function isClassName(value: string): value is SpellClassName {
  return (SPELL_CLASSES as readonly string[]).includes(value);
}

const ORNAMENT_GLYPH: Record<Exclude<OrnamentId, "custom">, string> = {
  star: "✦",
  fleur: "⚜",
  swords: "⚔",
  arcane: "☽✦☾",
  diamond: "◆",
  hedera: "❧",
  none: "",
};

export function ornamentGlyph(back: CardBackSettings): string {
  if (back.ornament === "custom") {
    return back.customOrnament.trim();
  }
  return ORNAMENT_GLYPH[back.ornament];
}
