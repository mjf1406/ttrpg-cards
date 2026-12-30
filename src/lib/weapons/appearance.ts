import {
  defaultBackSettings,
  defaultSharedAppearance,
  defaultSizeOverrides,
  isCardFont,
  isCardSize,
  isFontSize,
  isOverflowMode,
  isRecord,
  normalizeSharedAppearance,
  type SizeOverrides,
} from "@/lib/cards/appearance";
import { easeForDark } from "@/lib/cards/contrast";
import { loadMapPalette, type PaletteChoice } from "@/lib/cards/palettes";
import { isPriceMode, type PriceMode } from "@/lib/weapons/price";
import { WEAPON_RARITIES, type WeaponRarity } from "@/lib/weapons/types";

export const WEAPON_COLOR_MODES = ["rarity", "mono", "greyscale", "bw"] as const;
export type WeaponColorMode = (typeof WEAPON_COLOR_MODES)[number];

export const RARITY_MARK_MODES = ["letter", "icon"] as const;
export type RarityMarkMode = (typeof RARITY_MARK_MODES)[number];

type RarityPalette = Record<WeaponRarity, string>;

export const RARITY_PRESET_IDS = [
  "dnd",
  "wow",
  "diablo",
  "borderlands",
  "destiny",
  "pathfinder",
  "witcher",
  "genshin",
  "magic",
] as const;
export type RarityPresetId = (typeof RARITY_PRESET_IDS)[number];

export type RarityPreset = {
  id: RarityPresetId;
  light: RarityPalette;
  dark: RarityPalette;
};

const WOW_DARK: RarityPalette = {
  Common: "#e4e4e4",
  Uncommon: "#1ad600",
  Rare: "#1a82ea",
  "Very Rare": "#b44cf2",
  Legendary: "#ff8f1a",
  Artifact: "#f0d48f",
};

function darkPalette(light: RarityPalette): RarityPalette {
  const dark = { ...light };
  for (const rarity of WEAPON_RARITIES) dark[rarity] = easeForDark(light[rarity]);
  return dark;
}

function preset(id: RarityPresetId, light: RarityPalette, dark?: RarityPalette): RarityPreset {
  return { id, light, dark: dark ?? darkPalette(light) };
}

/**
 * Light colors are the game's item colors.
 * D&D is the default. Dark mode eases those colors.
 * Diablo II text colors: normal, magic, rare, crafted, set, unique.
 * Borderlands 2: white, green, blue, purple, orange, and cyan pearl (0, 255, 255).
 * Destiny 2: common, uncommon, rare, Legendary purple, Exotic gold, brighter exotic frame.
 * Pathfinder 2e trait fills from Archives of Nethys: uncommon #98513d, rare #002664, unique #54166e.
 * Common is black. Very Rare uses rare. Artifact uses unique. Pathfinder has four rarities.
 * Witcher 3 inventory names: common white, master blue, magic yellow, relic orange, witcher gear green.
 * Very Rare uses relic. Artifact uses witcher gear.
 * Genshin inventory cells: 1-star #73757b, 2-star #568c75, 3-star #557da2, 4-star #8968ae, 5-star #b77328.
 * Artifact uses the 5-star color. Genshin has five stars.
 * Magic set symbols from Keyrune: common, uncommon, rare, timeshifted, mythic.
 * Very Rare uses timeshifted. Artifact uses mythic.
 */
const DND_LIGHT: RarityPalette = {
  Common: "#242527",
  Uncommon: "#1fc219",
  Rare: "#4990e2",
  "Very Rare": "#9810e0",
  Legendary: "#fea227",
  Artifact: "#be8972",
};

export const RARITY_PRESETS: readonly RarityPreset[] = [
  // Common stays #242527. The dark ease turns that black into grey.
  preset("dnd", DND_LIGHT, { ...darkPalette(DND_LIGHT), Common: DND_LIGHT.Common }),
  preset(
    "wow",
    {
      Common: "#ffffff",
      Uncommon: "#1eff00",
      Rare: "#0070dd",
      "Very Rare": "#a335ee",
      Legendary: "#ff8000",
      Artifact: "#e6cc80",
    },
    WOW_DARK,
  ),
  preset("diablo", {
    Common: "#ffffff",
    Uncommon: "#6969ff",
    Rare: "#ffff64",
    "Very Rare": "#ffa800",
    Legendary: "#00ff00",
    Artifact: "#c7b377",
  }),
  preset("borderlands", {
    Common: "#ffffff",
    Uncommon: "#40bf26",
    Rare: "#2673f2",
    "Very Rare": "#9933e6",
    Legendary: "#ff7300",
    Artifact: "#00ffff",
  }),
  preset("destiny", {
    Common: "#c2bbb2",
    Uncommon: "#336b3e",
    Rare: "#567e9d",
    "Very Rare": "#4f3663",
    Legendary: "#cdad36",
    Artifact: "#e0c257",
  }),
  preset("pathfinder", {
    Common: "#000000",
    Uncommon: "#98513d",
    Rare: "#002664",
    "Very Rare": "#002664",
    Legendary: "#54166e",
    Artifact: "#54166e",
  }),
  preset("witcher", {
    Common: "#ffffff",
    Uncommon: "#5b92e5",
    Rare: "#e8c547",
    "Very Rare": "#d07a32",
    Legendary: "#6aa84f",
    Artifact: "#6aa84f",
  }),
  preset("genshin", {
    Common: "#73757b",
    Uncommon: "#568c75",
    Rare: "#557da2",
    "Very Rare": "#8968ae",
    Legendary: "#b77328",
    Artifact: "#b77328",
  }),
  preset("magic", {
    Common: "#1a1718",
    Uncommon: "#707883",
    Rare: "#a58e4a",
    "Very Rare": "#652978",
    Legendary: "#bf4427",
    Artifact: "#bf4427",
  }),
];

const RARITY_LIGHT = RARITY_PRESETS.map((item) => ({ id: item.id, colors: item.light }));

export const DEFAULT_RARITY_COLORS: RarityPalette = { ...RARITY_PRESETS[0].light };
export const DARK_RARITY_COLORS: RarityPalette = { ...RARITY_PRESETS[0].dark };

export function rarityPreset(id: RarityPresetId): RarityPreset {
  const preset = RARITY_PRESETS.find((item) => item.id === id);
  if (!preset) return RARITY_PRESETS[0];
  return preset;
}

export function activeRarityPreset(colors: RarityPalette): RarityPresetId | null {
  const preset = RARITY_PRESETS.find((item) =>
    WEAPON_RARITIES.every(
      (rarity) => item.light[rarity].toLowerCase() === colors[rarity].trim().toLowerCase(),
    ),
  );
  return preset?.id ?? null;
}

const LEGACY_RARITY_COLORS: Record<WeaponRarity, string> = {
  Common: "#6b7280",
  Uncommon: "#3f7a45",
  Rare: "#3d6cb5",
  "Very Rare": "#7b5aa8",
  Legendary: "#c4782b",
  Artifact: "#c44732",
};

export function rarityAccents(
  rarity: WeaponRarity,
  lightColor: string,
): { light: string; dark: string } {
  const light = lightColor.trim();
  const key = light.toLowerCase();
  for (const preset of RARITY_PRESETS) {
    if (preset.light[rarity].toLowerCase() === key) {
      return { light: preset.light[rarity], dark: preset.dark[rarity] };
    }
  }
  return { light, dark: light };
}

export type WeaponLayout = SizeOverrides & {
  showName: boolean;
  showRarity: boolean;
  showType: boolean;
  showStats: boolean;
  showDescription: boolean;
  footerText: string;
};

export type WeaponAppearance = ReturnType<typeof defaultSharedAppearance> & {
  colorMode: WeaponColorMode;
  priceMode: PriceMode;
  rarityMark: RarityMarkMode;
  rarityPalette: PaletteChoice<RarityPresetId>;
  rarityColors: Record<WeaponRarity, string>;
  customRarityColors: Record<WeaponRarity, string>;
  layout: WeaponLayout;
};

export function defaultWeaponLayout(): WeaponLayout {
  return {
    showName: true,
    showRarity: true,
    showType: true,
    showStats: true,
    showDescription: true,
    footerText: "",
    ...defaultSizeOverrides(),
  };
}

export function defaultWeaponAppearance(): WeaponAppearance {
  return {
    ...defaultSharedAppearance(),
    colorMode: "rarity",
    priceMode: "raw",
    rarityMark: "letter",
    rarityPalette: "dnd",
    rarityColors: { ...DEFAULT_RARITY_COLORS },
    customRarityColors: { ...DEFAULT_RARITY_COLORS },
    layout: defaultWeaponLayout(),
    back: defaultBackSettings(),
  };
}

function isColorMode(value: unknown): value is WeaponColorMode {
  return (WEAPON_COLOR_MODES as readonly string[]).includes(String(value));
}

function isRarityMarkMode(value: unknown): value is RarityMarkMode {
  return (RARITY_MARK_MODES as readonly string[]).includes(String(value));
}

export function normalizeWeaponAppearance(value: unknown): WeaponAppearance {
  const base = defaultWeaponAppearance();
  const shared = normalizeSharedAppearance(value, base);
  if (!isRecord(value)) {
    return {
      ...base,
      ...shared,
      layout: base.layout,
      rarityMark: base.rarityMark,
      rarityPalette: base.rarityPalette,
      rarityColors: base.rarityColors,
      customRarityColors: base.customRarityColors,
    };
  }
  const rawColors = { ...base.rarityColors };
  if (isRecord(value.rarityColors)) {
    for (const rarity of WEAPON_RARITIES) {
      const next = value.rarityColors[rarity];
      if (typeof next === "string") {
        const trimmed = next.trim();
        rawColors[rarity] =
          trimmed.toLowerCase() === LEGACY_RARITY_COLORS[rarity].toLowerCase()
            ? DEFAULT_RARITY_COLORS[rarity]
            : trimmed;
      }
    }
  }
  const loaded = loadMapPalette(
    WEAPON_RARITIES,
    RARITY_PRESET_IDS,
    RARITY_LIGHT,
    rawColors,
    value.rarityPalette,
    value.customRarityColors,
    base.rarityColors,
  );
  return {
    ...base,
    ...shared,
    colorMode: isColorMode(value.colorMode) ? value.colorMode : base.colorMode,
    priceMode: isPriceMode(value.priceMode) ? value.priceMode : base.priceMode,
    rarityMark: isRarityMarkMode(value.rarityMark) ? value.rarityMark : base.rarityMark,
    rarityPalette: loaded.palette,
    rarityColors: loaded.colors,
    customRarityColors: loaded.customColors,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
    size: isCardSize(shared.size) ? shared.size : base.size,
    font: isCardFont(shared.font) ? shared.font : base.font,
    fontSize: isFontSize(shared.fontSize) ? shared.fontSize : base.fontSize,
    overflow: isOverflowMode(shared.overflow) ? shared.overflow : base.overflow,
  };
}
