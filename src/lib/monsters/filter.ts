import { isRecord } from "@/lib/cards/appearance";
import { storedChoice, storedText } from "@/lib/cards/storedFilters";
import { CREATURE_TYPES, MONSTER_GROUPS, type Monster } from "@/lib/monsters/types";

export type MonsterFilters = {
  query: string;
  type: string;
  group: string;
};

export function defaultMonsterFilters(): MonsterFilters {
  return { query: "", type: "", group: "" };
}

export function normalizeMonsterFilters(value: unknown): MonsterFilters | null {
  if (!isRecord(value)) return null;
  return {
    query: storedText(value.query),
    type: storedChoice(value.type, CREATURE_TYPES),
    group: storedChoice(value.group, MONSTER_GROUPS),
  };
}

export function monsterMatches(monster: Monster, filters: MonsterFilters): boolean {
  const query = filters.query.trim().toLowerCase();
  if (query && !monster.name.toLowerCase().includes(query)) return false;
  if (filters.type && monster.type !== filters.type) return false;
  if (filters.group && monster.group !== filters.group) return false;
  return true;
}

export function filterMonsters(monsters: readonly Monster[], filters: MonsterFilters): Monster[] {
  return monsters.filter((monster) => monsterMatches(monster, filters));
}
