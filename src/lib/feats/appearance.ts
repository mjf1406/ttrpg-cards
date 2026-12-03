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
import { FEAT_CATEGORIES, type FeatCategory } from "@/lib/feats/types";

export const FEAT_COLOR_MODES = ["category", "mono", "greyscale", "bw"] as const;
export type FeatColorMode = (typeof FEAT_COLOR_MODES)[number];

export const FEAT_PALETTE_IDS = ["classic", "bright", "muted", "heraldic"] as const;
export type FeatPaletteId = (typeof FEAT_PALETTE_IDS)[number];

export const DEFAULT_CATEGORY_COLORS: Record<FeatCategory, string> = {
  Origin: "#2f4f86",
  General: "#2f5e3a",
  "Fighting Style": "#7a2e2e",
  "Epic Boon": "#8a6a1e",
};

const BRIGHT_CATEGORIES: Record<FeatCategory, string> = {
  Origin: "#1d4ed8",
  General: "#15803d",
  "Fighting Style": "#b91c1c",
  "Epic Boon": "#ca8a04",
};

const HERALDIC_CATEGORIES: Record<FeatCategory, string> = {
  Origin: "#0033a0",
  General: "#007a3d",
  "Fighting Style": "#c8102e",
  "Epic Boon": "#c5a017",
};

function muteCategories(colors: Record<FeatCategory, string>): Record<FeatCategory, string> {
  const next = { ...colors };
  for (const category of FEAT_CATEGORIES)
    next[category] = mixHex(colors[category], "#6b7280", 0.42);
  return next;
}

export const FEAT_PALETTES: readonly {
  id: FeatPaletteId;
  colors: Record<FeatCategory, string>;
}[] = [
  { id: "classic", colors: DEFAULT_CATEGORY_COLORS },
  { id: "bright", colors: BRIGHT_CATEGORIES },
  { id: "muted", colors: muteCategories(DEFAULT_CATEGORY_COLORS) },
  { id: "heraldic", colors: HERALDIC_CATEGORIES },
];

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
  categoryPalette: PaletteChoice<FeatPaletteId>;
  categoryColors: Record<FeatCategory, string>;
  customCategoryColors: Record<FeatCategory, string>;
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
    categoryPalette: "classic",
    categoryColors: { ...DEFAULT_CATEGORY_COLORS },
    customCategoryColors: { ...DEFAULT_CATEGORY_COLORS },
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
      categoryPalette: base.categoryPalette,
      categoryColors: base.categoryColors,
      customCategoryColors: base.customCategoryColors,
      colorMode: base.colorMode,
    };
  }
  const loaded = loadMapPalette(
    FEAT_CATEGORIES,
    FEAT_PALETTE_IDS,
    FEAT_PALETTES,
    value.categoryColors,
    value.categoryPalette,
    value.customCategoryColors,
    base.categoryColors,
  );
  return {
    ...base,
    ...shared,
    colorMode: isColorMode(value.colorMode) ? value.colorMode : base.colorMode,
    categoryPalette: loaded.palette,
    categoryColors: loaded.colors,
    customCategoryColors: loaded.customColors,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
  };
}
