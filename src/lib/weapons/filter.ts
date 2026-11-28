import { primaryRarity, type MagicWeapon } from "@/lib/weapons/types";

export type WeaponFilters = {
  query: string;
  category: string;
  rarity: string;
  attunement: "" | "yes" | "no";
};

export function defaultWeaponFilters(): WeaponFilters {
  return { query: "", category: "", rarity: "", attunement: "" };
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
