import {
  defaultBackSettings,
  defaultSharedAppearance,
  defaultSizeOverrides,
  isRecord,
  normalizeSharedAppearance,
  type SizeOverrides,
} from "@/lib/cards/appearance";
import { DEFAULT_CLASS_COLORS } from "@/lib/spells/appearance";
import { FEATURE_CLASSES, type FeatureClassName } from "@/lib/classFeatures/types";

export const FEATURE_COLOR_MODES = ["class", "mono", "greyscale", "bw"] as const;
export type FeatureColorMode = (typeof FEATURE_COLOR_MODES)[number];

export const FEATURE_CLASS_COLORS: Record<FeatureClassName, string> = {
  Barbarian: "#8a3a3a",
  Bard: DEFAULT_CLASS_COLORS.Bard,
  Cleric: DEFAULT_CLASS_COLORS.Cleric,
  Druid: DEFAULT_CLASS_COLORS.Druid,
  Fighter: "#7a4a32",
  Monk: "#c4a035",
  Paladin: DEFAULT_CLASS_COLORS.Paladin,
  Ranger: DEFAULT_CLASS_COLORS.Ranger,
  Rogue: "#3e4a5c",
  Sorcerer: DEFAULT_CLASS_COLORS.Sorcerer,
  Warlock: DEFAULT_CLASS_COLORS.Warlock,
  Wizard: DEFAULT_CLASS_COLORS.Wizard,
};

export type FeatureLayout = SizeOverrides & {
  showName: boolean;
  showLevel: boolean;
  showClass: boolean;
  showDescription: boolean;
  footerText: string;
};

export type FeatureAppearance = ReturnType<typeof defaultSharedAppearance> & {
  colorMode: FeatureColorMode;
  classColors: Record<FeatureClassName, string>;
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
    classColors: { ...FEATURE_CLASS_COLORS },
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
      classColors: base.classColors,
      colorMode: base.colorMode,
    };
  }
  const colors = { ...base.classColors };
  if (isRecord(value.classColors)) {
    for (const className of FEATURE_CLASSES) {
      const next = value.classColors[className];
      if (typeof next === "string") colors[className] = next;
    }
  }
  return {
    ...base,
    ...shared,
    colorMode: isColorMode(value.colorMode) ? value.colorMode : base.colorMode,
    classColors: colors,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
  };
}
