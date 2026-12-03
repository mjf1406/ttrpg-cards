import {
  defaultCustomLook,
  isCardLook,
  readColorPlace,
  readCustomLook,
  type CardLookId,
  type ColorPlace,
  type CustomLook,
} from "@/lib/cards/looks";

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

export const FONT_SIZE_IDS = ["small", "medium", "large", "custom"] as const;
export type FontSizeId = (typeof FONT_SIZE_IDS)[number];
type NamedFontSize = Exclude<FontSizeId, "custom">;

export function isFontSize(value: unknown): value is FontSizeId {
  return typeof value === "string" && (FONT_SIZE_IDS as readonly string[]).includes(value);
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

export const FONT_PRESETS: Record<NamedFontSize, FontMetrics> = {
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
  "image",
  "icon",
  "none",
] as const;
export type OrnamentId = (typeof ORNAMENTS)[number];

/** Raw file size before the data URL is stored on the deck. */
export const ORNAMENT_IMAGE_MAX_BYTES = 400 * 1024;

export const ORNAMENT_IMAGE_ACCEPT = "image/png,image/webp";

const ORNAMENT_IMAGE_DATA_PREFIXES = ["data:image/png;base64,", "data:image/webp;base64,"] as const;

const ORNAMENT_ICON_ID = /^(?:fas|far):[a-z0-9]+(?:-[a-z0-9]+)*$/;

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
  ornamentImage: string;
  ornamentIcon: string;
  font: BackFontId;
  bold: boolean;
  italic: boolean;
  ornamentSize: number;
  flip: "long" | "short";
  offsetIn: number;
};

export const TYPE_PT_MIN = 4;
export const TYPE_PT_MAX = 24;
export const TYPE_PT_STEP = 0.5;

export const TYPE_PT_KEYS = [
  "namePt",
  "schoolPt",
  "statsPt",
  "bodyPt",
  "higherPt",
  "footerPt",
] as const;
export type TypePtKey = (typeof TYPE_PT_KEYS)[number];

export type SharedAppearance = {
  size: CardSizeId;
  font: CardFontId;
  fontSize: FontSizeId;
  customType: FontMetrics;
  scaleTogether: boolean;
  monoColor: string;
  look: CardLookId;
  customLook: CustomLook;
  colorPlace: ColorPlace;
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
    ornamentImage: "",
    ornamentIcon: "",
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
    font: "lexend",
    fontSize: "small",
    customType: { ...FONT_PRESETS.small },
    scaleTogether: true,
    monoColor: "#1f2937",
    look: "classic",
    customLook: defaultCustomLook(),
    colorPlace: "header",
    overflow: "split",
    back: defaultBackSettings(),
    layout: defaultSizeOverrides(),
  };
}

export function snapTypePt(value: number): number {
  const snapped = Math.round(value / TYPE_PT_STEP) * TYPE_PT_STEP;
  const clamped = Math.min(TYPE_PT_MAX, Math.max(TYPE_PT_MIN, snapped));
  return Number(clamped.toFixed(1));
}

export function withTypeSize(
  metrics: FontMetrics,
  key: TypePtKey,
  next: number,
  scaleTogether: boolean,
): FontMetrics {
  const target = snapTypePt(next);
  if (!scaleTogether) return { ...metrics, [key]: target };
  const previous = metrics[key];
  if (!Number.isFinite(previous) || previous === 0) return { ...metrics, [key]: target };
  const ratio = target / previous;
  const scaled: FontMetrics = { ...metrics, [key]: target };
  for (const other of TYPE_PT_KEYS) {
    if (other === key) continue;
    scaled[other] = snapTypePt(metrics[other] * ratio);
  }
  return scaled;
}

export function metricsFor(appearance: {
  fontSize: FontSizeId;
  customType: FontMetrics;
  layout: SizeOverrides;
}): FontMetrics {
  const preset =
    appearance.fontSize === "custom" ? appearance.customType : FONT_PRESETS[appearance.fontSize];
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

export function applyFontSize<T extends SharedAppearance>(appearance: T, fontSize: FontSizeId): T {
  if (fontSize === appearance.fontSize) return appearance;
  if (fontSize === "custom") {
    return resetSizeOverrides({
      ...appearance,
      fontSize,
      customType: metricsFor(appearance),
    });
  }
  return resetSizeOverrides({ ...appearance, fontSize });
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

const ORNAMENT_GLYPH: Record<Exclude<OrnamentId, "custom" | "image" | "icon">, string> = {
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
  if (back.ornament === "image" || back.ornament === "icon") return "";
  return ORNAMENT_GLYPH[back.ornament];
}

export function isOrnamentId(value: unknown): value is OrnamentId {
  return typeof value === "string" && (ORNAMENTS as readonly string[]).includes(value);
}

export function isOrnamentImageType(type: string): boolean {
  return type === "image/png" || type === "image/webp";
}

export function readOrnamentImage(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  const prefix = ORNAMENT_IMAGE_DATA_PREFIXES.find((item) => trimmed.startsWith(item));
  if (!prefix || trimmed.length <= prefix.length) return "";
  return trimmed;
}

export function readOrnamentIcon(value: unknown): string {
  if (typeof value !== "string") return "";
  return ORNAMENT_ICON_ID.test(value) ? value : "";
}

export function normalizeBackSettings(
  value: unknown,
  base: CardBackSettings = defaultBackSettings(),
): CardBackSettings {
  if (!isRecord(value)) return { ...base };
  return {
    ...base,
    ...(value as Partial<CardBackSettings>),
    ornament: isOrnamentId(value.ornament)
      ? value.ornament
      : typeof value.ornament === "string"
        ? "star"
        : base.ornament,
    customOrnament:
      typeof value.customOrnament === "string" ? value.customOrnament : base.customOrnament,
    ornamentImage: readOrnamentImage(value.ornamentImage),
    ornamentIcon: readOrnamentIcon(value.ornamentIcon),
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readCustomType(value: unknown, fallback: FontMetrics): FontMetrics {
  if (!isRecord(value)) return fallback;
  const next = { ...fallback };
  for (const key of TYPE_PT_KEYS) {
    const raw = value[key];
    if (typeof raw === "number" && Number.isFinite(raw)) next[key] = snapTypePt(raw);
  }
  if (
    typeof value.lineHeight === "number" &&
    Number.isFinite(value.lineHeight) &&
    value.lineHeight > 0
  ) {
    next.lineHeight = value.lineHeight;
  }
  return next;
}

export function customTypeFromNumbers(
  values: readonly number[],
  fallback: FontMetrics,
): FontMetrics | null {
  if (values.length < 6 || values.slice(0, 6).some((item) => !Number.isFinite(item))) return null;
  const [namePt, schoolPt, statsPt, bodyPt, higherPt, footerPt] = values;
  const lineHeight =
    values.length >= 7 &&
    typeof values[6] === "number" &&
    Number.isFinite(values[6]) &&
    values[6] > 0
      ? values[6]
      : fallback.lineHeight;
  return {
    namePt: snapTypePt(namePt ?? fallback.namePt),
    schoolPt: snapTypePt(schoolPt ?? fallback.schoolPt),
    statsPt: snapTypePt(statsPt ?? fallback.statsPt),
    bodyPt: snapTypePt(bodyPt ?? fallback.bodyPt),
    higherPt: snapTypePt(higherPt ?? fallback.higherPt),
    footerPt: snapTypePt(footerPt ?? fallback.footerPt),
    lineHeight,
  };
}

export function normalizeSharedAppearance(
  value: unknown,
  base: SharedAppearance = defaultSharedAppearance(),
): SharedAppearance {
  if (!isRecord(value)) return base;
  const look = isCardLook(value.look) ? value.look : base.look;
  const customLook = readCustomLook(value.customLook, base.customLook);
  return {
    ...base,
    size: isCardSize(value.size) ? value.size : base.size,
    font: isCardFont(value.font) ? value.font : base.font,
    fontSize: isFontSize(value.fontSize) ? value.fontSize : base.fontSize,
    customType: readCustomType(value.customType, base.customType),
    scaleTogether:
      typeof value.scaleTogether === "boolean" ? value.scaleTogether : base.scaleTogether,
    monoColor: typeof value.monoColor === "string" ? value.monoColor : base.monoColor,
    look,
    customLook,
    colorPlace: readColorPlace(value.colorPlace, look, customLook),
    overflow: isOverflowMode(value.overflow) ? value.overflow : base.overflow,
    layout: {
      ...base.layout,
      ...(isRecord(value.layout) ? value.layout : {}),
    },
    back: normalizeBackSettings(value.back, base.back),
  };
}
