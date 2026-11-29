import { createWorkshopStore } from "@/lib/cards/store";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import {
  defaultMonsterAppearance,
  normalizeMonsterAppearance,
  type MonsterAppearance,
} from "@/lib/monsters/appearance";
import { readMonsters } from "@/lib/monsters/catalog";
import type { Monster } from "@/lib/monsters/types";

const store = createWorkshopStore<Monster, MonsterAppearance>({
  storageKey: STORAGE_KEYS.monsterWorkshop,
  emptyAppearance: defaultMonsterAppearance,
  normalizeAppearance: normalizeMonsterAppearance,
  readItems: readMonsters,
});

export const readMonsterWorkshop = store.read;
export const writeMonsterWorkshop = store.write;
