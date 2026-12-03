import {
  defaultBackSettings,
  defaultSharedAppearance,
  defaultSizeOverrides,
  isRecord,
  normalizeSharedAppearance,
  type SizeOverrides,
} from "@/lib/cards/appearance";
import {
  CLASS_PALETTE_IDS,
  CLASS_PALETTES,
  pickClassColors,
  type ClassPaletteId,
} from "@/lib/cards/classPalettes";
import { loadMapPalette, type PaletteChoice } from "@/lib/cards/palettes";
import { FEATURE_CLASSES, type FeatureClassName } from "@/lib/classFeatures/types";

export const FEATURE_COLOR_MODES = ["class", "mono", "greyscale", "bw"] as const;
export type FeatureColorMode = (typeof FEATURE_COLOR_MODES)[number];

export const FEATURE_CLASS_COLORS: Record<FeatureClassName, string> = pickClassColors(
  CLASS_PALETTES[0].colors,
  FEATURE_CLASSES,
);

export const FEATURE_CLASS_PALETTES: readonly {
  id: ClassPaletteId;
  colors: Record<FeatureClassName, string>;
}[] = CLASS_PALETTES.map((preset) => ({
  id: preset.id,
  colors: pickClassColors(preset.colors, FEATURE_CLASSES),
}));

export type FeatureLayout = SizeOverrides & {
  showName: boolean;
  showLevel: boolean;
  showClass: boolean;
  showDescription: boolean;
  footerText: string;
};

export type FeatureAppearance = ReturnType<typeof defaultSharedAppearance> & {
  colorMode: FeatureColorMode;
  classPalette: PaletteChoice<ClassPaletteId>;
  classColors: Record<FeatureClassName, string>;
  customClassColors: Record<FeatureClassName, string>;
  layout: FeatureLayout;
};

export function defaultFeatureLayout(): FeatureLayout {
  return {
    showName: true,
    showLevel: true,
    showClass: true,
    showDescription: true,
    footerText: "",
    ...defaultSizeOverrides(),
  };
}

export function defaultFeatureAppearance(): FeatureAppearance {
  return {
    ...defaultSharedAppearance(),
    colorMode: "class",
    classPalette: "classic",
    classColors: { ...FEATURE_CLASS_COLORS },
    customClassColors: { ...FEATURE_CLASS_COLORS },
    layout: defaultFeatureLayout(),
    back: defaultBackSettings(),
  };
}

function isColorMode(value: unknown): value is FeatureColorMode {
  return (FEATURE_COLOR_MODES as readonly string[]).includes(String(value));
}

export function normalizeFeatureAppearance(value: unknown): FeatureAppearance {
  const base = defaultFeatureAppearance();
  const shared = normalizeSharedAppearance(value, base);
  if (!isRecord(value)) {
    return {
      ...base,
      ...shared,
      layout: base.layout,
      classPalette: base.classPalette,
      classColors: base.classColors,
      customClassColors: base.customClassColors,
      colorMode: base.colorMode,
    };
  }
  const loaded = loadMapPalette(
    FEATURE_CLASSES,
    CLASS_PALETTE_IDS,
    FEATURE_CLASS_PALETTES,
    value.classColors,
    value.classPalette,
    value.customClassColors,
    base.classColors,
  );
  return {
    ...base,
    ...shared,
    colorMode: isColorMode(value.colorMode) ? value.colorMode : base.colorMode,
    classPalette: loaded.palette,
    classColors: loaded.colors,
    customClassColors: loaded.customColors,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
  };
}
