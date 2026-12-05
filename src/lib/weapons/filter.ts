import { isRecord } from "@/lib/cards/appearance";
import { storedChoice, storedText } from "@/lib/cards/storedFilters";
import {
  ITEM_CATEGORIES,
  WEAPON_RARITIES,
  primaryRarity,
  type MagicWeapon,
} from "@/lib/weapons/types";

export type WeaponFilters = {
  query: string;
  category: string;
  rarity: string;
  attunement: "" | "yes" | "no";
};

export function defaultWeaponFilters(): WeaponFilters {
  return { query: "", category: "", rarity: "", attunement: "" };
}

export function normalizeWeaponFilters(value: unknown): WeaponFilters | null {
  if (!isRecord(value)) return null;
  const attunement =
    value.attunement === "yes" || value.attunement === "no" ? value.attunement : "";
  return {
    query: storedText(value.query),
    category: storedChoice(value.category, ITEM_CATEGORIES),
    rarity: storedChoice(value.rarity, WEAPON_RARITIES),
    attunement,
  };
}

export function weaponMatches(weapon: MagicWeapon, filters: WeaponFilters): boolean {
  const query = filters.query.trim().toLowerCase();
  if (query && !weapon.name.toLowerCase().includes(query)) return false;
  if (filters.category && weapon.category !== filters.category) return false;
  if (filters.rarity && primaryRarity(weapon.rarity) !== filters.rarity) return false;
  if (filters.attunement === "yes" && !weapon.attunement) return false;
  if (filters.attunement === "no" && weapon.attunement) return false;
  return true;
}

export function filterWeapons(
  weapons: readonly MagicWeapon[],
  filters: WeaponFilters,
): MagicWeapon[] {
  return weapons.filter((weapon) => weaponMatches(weapon, filters));
}
