import { createWorkshopStore } from "@/lib/cards/store";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import {
  defaultWeaponAppearance,
  normalizeWeaponAppearance,
  type WeaponAppearance,
} from "@/lib/weapons/appearance";
import { readWeapons } from "@/lib/weapons/catalog";
import type { MagicWeapon } from "@/lib/weapons/types";

const store = createWorkshopStore<MagicWeapon, WeaponAppearance>({
  storageKey: STORAGE_KEYS.weaponWorkshop,
  emptyAppearance: defaultWeaponAppearance,
  normalizeAppearance: normalizeWeaponAppearance,
  readItems: readWeapons,
});

export const readWeaponWorkshop = store.read;
export const writeWeaponWorkshop = store.write;
