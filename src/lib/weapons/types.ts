export const WEAPON_RARITIES = [
  "Common",
  "Uncommon",
  "Rare",
  "Very Rare",
  "Legendary",
  "Artifact",
] as const;

export const ITEM_CATEGORIES = [
  "Armor",
  "Potion",
  "Ring",
  "Rod",
  "Scroll",
  "Staff",
  "Wand",
  "Weapon",
  "Wondrous Item",
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const CATEGORY_LABEL_KEYS = {
  Armor: "category_Armor",
  Potion: "category_Potion",
  Ring: "category_Ring",
  Rod: "category_Rod",
  Scroll: "category_Scroll",
  Staff: "category_Staff",
  Wand: "category_Wand",
  Weapon: "category_Weapon",
  "Wondrous Item": "category_WondrousItem",
} as const satisfies Record<ItemCategory, string>;

export function isItemCategory(value: string): value is ItemCategory {
  return (ITEM_CATEGORIES as readonly string[]).includes(value);
}

export type WeaponRarity = (typeof WEAPON_RARITIES)[number];

export const PRICE_BANDS = ["minor", "major", "wondrous"] as const;
export type PriceBand = (typeof PRICE_BANDS)[number];

export const RARITY_MARK_KEYS = {
  Common: "markCommon",
  Uncommon: "markUncommon",
  Rare: "markRare",
  "Very Rare": "markVeryRare",
  Legendary: "markLegendary",
  Artifact: "markArtifact",
} as const satisfies Record<WeaponRarity, string>;

export type WeaponEntry = {
  name: string;
  text: string;
};

export type WeaponTable = {
  name: string;
  columns: string[];
  rows: string[][];
  note?: string;
};

export type WeaponVariant = {
  name: string;
  rarity: string;
};

export type MagicWeapon = {
  id: string;
  name: string;
  category: string;
  rarity: string;
  attunement: string | null;
  priceBand: PriceBand;
  typeLine: string;
  description: string;
  entries: WeaponEntry[];
  variants: WeaponVariant[];
  tables: WeaponTable[];
};

export function weaponKey(weapon: Pick<MagicWeapon, "id">): string {
  return weapon.id;
}

export function primaryRarity(rarity: string): WeaponRarity | null {
  const first = rarity.split(",")[0]?.trim() ?? "";
  if ((WEAPON_RARITIES as readonly string[]).includes(first)) return first as WeaponRarity;
  return null;
}
