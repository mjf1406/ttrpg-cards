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
};

export const CARD_SIZES: Record<CardSizeId, CardSizeSpec> = {
  poker: { id: "poker", widthIn: 2.5, heightIn: 3.5 },
  bridge: { id: "bridge", widthIn: 2.25, heightIn: 3.5 },
  max6: { id: "max6", widthIn: 2.6, heightIn: 5.25 },
  max6w: { id: "max6w", widthIn: 4, heightIn: 3.4 },
  tarot: { id: "tarot", widthIn: 2.75, heightIn: 4.75 },
  a7: { id: "a7", widthIn: 2.9, heightIn: 4.1 },
  index: { id: "index", widthIn: 3, heightIn: 5 },
  max4: { id: "max4", widthIn: 4, heightIn: 5.25 },
  large: { id: "large", widthIn: 4, heightIn: 6 },
};

export function isCardSize(value: unknown): value is CardSizeId {
  return typeof value === "string" && (CARD_SIZE_IDS as readonly string[]).includes(value);
}

export const FONT_SIZE_IDS = ["small", "medium", "large"] as const;
export type FontSizeId = (typeof FONT_SIZE_IDS)[number];

export function isFontSize(value: unknown): value is FontSizeId {
  return value === "small" || value === "medium" || value === "large";
}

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

export const OVERFLOW_MODES = ["truncate", "split"] as const;
export type OverflowMode = (typeof OVERFLOW_MODES)[number];

export function isOverflowMode(value: unknown): value is OverflowMode {
  return value === "truncate" || value === "split";
}

export const BASE_COLOR_MODES = ["mono", "greyscale", "bw"] as const;
export type BaseColorMode = (typeof BASE_COLOR_MODES)[number];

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

export type SizeOverrides = {
  namePt: number | null;
  schoolPt: number | null;
  statsPt: number | null;
  bodyPt: number | null;
  higherPt: number | null;
  footerPt: number | null;
  lineHeight: number | null;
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

export type SharedAppearance = {
  size: CardSizeId;
  font: CardFontId;
  fontSize: FontSizeId;
  monoColor: string;
  overflow: OverflowMode;
  back: CardBackSettings;
  layout: SizeOverrides;
};

export function defaultSizeOverrides(): SizeOverrides {
  return {
    namePt: null,
    schoolPt: null,
    statsPt: null,
    bodyPt: null,
    higherPt: null,
    footerPt: null,
    lineHeight: null,
  };
}

export function defaultBackSettings(): CardBackSettings {
  return {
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
  };
}

export function defaultSharedAppearance(): SharedAppearance {
  return {
    size: "poker",
    font: "serif",
    fontSize: "medium",
    monoColor: "#1f2937",
    overflow: "split",
    back: defaultBackSettings(),
    layout: defaultSizeOverrides(),
  };
}

export function metricsFor(appearance: {
  fontSize: FontSizeId;
  layout: SizeOverrides;
}): FontMetrics {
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

export function resetSizeOverrides<T extends { layout: SizeOverrides }>(appearance: T): T {
  return {
    ...appearance,
    layout: {
      ...appearance.layout,
      ...defaultSizeOverrides(),
    },
  };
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

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function normalizeSharedAppearance(
  value: unknown,
  base: SharedAppearance = defaultSharedAppearance(),
): SharedAppearance {
  if (!isRecord(value)) return base;
  return {
    ...base,
    size: isCardSize(value.size) ? value.size : base.size,
    font: isCardFont(value.font) ? value.font : base.font,
    fontSize: isFontSize(value.fontSize) ? value.fontSize : base.fontSize,
    monoColor: typeof value.monoColor === "string" ? value.monoColor : base.monoColor,
    overflow: isOverflowMode(value.overflow) ? value.overflow : base.overflow,
    layout: {
      ...base.layout,
      ...(isRecord(value.layout) ? value.layout : {}),
    },
    back: {
      ...base.back,
      ...(isRecord(value.back) ? value.back : {}),
    },
  };
}
