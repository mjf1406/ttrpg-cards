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
import { WEAPON_RARITIES, type WeaponRarity } from "@/lib/weapons/types";

export const WEAPON_COLOR_MODES = ["rarity", "mono", "greyscale", "bw"] as const;
export type WeaponColorMode = (typeof WEAPON_COLOR_MODES)[number];

export const DEFAULT_RARITY_COLORS: Record<WeaponRarity, string> = {
  Common: "#6b7280",
  Uncommon: "#3f7a45",
  Rare: "#3d6cb5",
  "Very Rare": "#7b5aa8",
  Legendary: "#c4782b",
  Artifact: "#c44732",
};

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
  rarityColors: Record<WeaponRarity, string>;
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
    rarityColors: { ...DEFAULT_RARITY_COLORS },
    layout: defaultWeaponLayout(),
    back: defaultBackSettings(),
  };
}

function isColorMode(value: unknown): value is WeaponColorMode {
  return (WEAPON_COLOR_MODES as readonly string[]).includes(String(value));
}

export function normalizeWeaponAppearance(value: unknown): WeaponAppearance {
  const base = defaultWeaponAppearance();
  const shared = normalizeSharedAppearance(value, base);
  if (!isRecord(value))
    return { ...base, ...shared, layout: base.layout, rarityColors: base.rarityColors };
  const colors = { ...base.rarityColors };
  if (isRecord(value.rarityColors)) {
    for (const rarity of WEAPON_RARITIES) {
      const next = value.rarityColors[rarity];
      if (typeof next === "string") colors[rarity] = next;
    }
  }
  return {
    ...base,
    ...shared,
    colorMode: isColorMode(value.colorMode) ? value.colorMode : base.colorMode,
    rarityColors: colors,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
    size: isCardSize(shared.size) ? shared.size : base.size,
    font: isCardFont(shared.font) ? shared.font : base.font,
    fontSize: isFontSize(shared.fontSize) ? shared.fontSize : base.fontSize,
    overflow: isOverflowMode(shared.overflow) ? shared.overflow : base.overflow,
  };
}
