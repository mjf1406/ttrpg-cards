import {
  defaultBackSettings,
  defaultSharedAppearance,
  defaultSizeOverrides,
  isRecord,
  normalizeSharedAppearance,
  type SizeOverrides,
} from "@/lib/cards/appearance";
import { FEAT_CATEGORIES, type FeatCategory } from "@/lib/feats/types";

export const FEAT_COLOR_MODES = ["category", "mono", "greyscale", "bw"] as const;
export type FeatColorMode = (typeof FEAT_COLOR_MODES)[number];

export const DEFAULT_CATEGORY_COLORS: Record<FeatCategory, string> = {
  Origin: "#2f4f86",
  General: "#2f5e3a",
  "Fighting Style": "#7a2e2e",
  "Epic Boon": "#8a6a1e",
};

export type FeatLayout = SizeOverrides & {
  showName: boolean;
  showLevel: boolean;
  showCategory: boolean;
  showStats: boolean;
  showDescription: boolean;
  footerText: string;
};

export type FeatAppearance = ReturnType<typeof defaultSharedAppearance> & {
  colorMode: FeatColorMode;
  categoryColors: Record<FeatCategory, string>;
  layout: FeatLayout;
};

export function defaultFeatLayout(): FeatLayout {
  return {
    showName: true,
    showLevel: true,
    showCategory: true,
    showStats: true,
    showDescription: true,
    footerText: "",
    ...defaultSizeOverrides(),
  };
}

export function defaultFeatAppearance(): FeatAppearance {
  return {
    ...defaultSharedAppearance(),
    colorMode: "category",
    categoryColors: { ...DEFAULT_CATEGORY_COLORS },
    layout: defaultFeatLayout(),
    back: defaultBackSettings(),
  };
}

function isColorMode(value: unknown): value is FeatColorMode {
  return (FEAT_COLOR_MODES as readonly string[]).includes(String(value));
}

export function normalizeFeatAppearance(value: unknown): FeatAppearance {
  const base = defaultFeatAppearance();
  const shared = normalizeSharedAppearance(value, base);
  if (!isRecord(value)) {
    return {
      ...base,
      ...shared,
      layout: base.layout,
      categoryColors: base.categoryColors,
      colorMode: base.colorMode,
    };
  }
  const colors = { ...base.categoryColors };
  if (isRecord(value.categoryColors)) {
    for (const category of FEAT_CATEGORIES) {
      const next = value.categoryColors[category];
      if (typeof next === "string") colors[category] = next;
    }
  }
  return {
    ...base,
    ...shared,
    colorMode: isColorMode(value.colorMode) ? value.colorMode : base.colorMode,
    categoryColors: colors,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
  };
}
