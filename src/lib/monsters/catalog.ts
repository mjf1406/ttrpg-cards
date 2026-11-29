import rawMonsters from "@/jsons/monsters.json" with { type: "json" };

import { isRecord } from "@/lib/cards/appearance";
import {
  isMonsterGroup,
  monsterKey,
  type AbilityScore,
  type Monster,
  type MonsterEntry,
  type MonsterGroup,
} from "@/lib/monsters/types";

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function readEntries(value: unknown): MonsterEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: MonsterEntry[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const name = asString(entry.name).trim();
    const text = asString(entry.text).trim();
    if (!name && !text) continue;
    entries.push({ name, text });
  }
  return entries;
}

function readAbility(value: unknown): AbilityScore {
  if (!isRecord(value)) return { score: 0, mod: 0, save: 0 };
  return { score: asNumber(value.score), mod: asNumber(value.mod), save: asNumber(value.save) };
}

function readAbilities(value: unknown): Monster["abilities"] {
  const source = isRecord(value) ? value : {};
  return {
    str: readAbility(source.str),
    dex: readAbility(source.dex),
    con: readAbility(source.con),
    int: readAbility(source.int),
    wis: readAbility(source.wis),
    cha: readAbility(source.cha),
  };
}

function readHitPoints(value: unknown): Monster["hp"] {
  if (!isRecord(value)) return { average: 0, formula: "" };
  return { average: asNumber(value.average), formula: asString(value.formula).trim() };
}

function readInitiative(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (!isRecord(value)) return "";
  return asString(value.modifier).trim();
}

function readImmunities(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (!isRecord(value)) return "";
  const parts = ["damage", "conditions"].map((key) => {
    const list = value[key];
    if (!Array.isArray(list)) return "";
    return list
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean)
      .join(", ");
  });
  return parts.filter(Boolean).join("; ");
}

function readGroup(value: unknown): MonsterGroup {
  const group = asString(value);
  return isMonsterGroup(group) ? group : "monster";
}

export function normalizeMonster(raw: unknown): Monster | null {
  if (!isRecord(raw)) return null;
  const id = asString(raw.id).trim();
  const name = asString(raw.name).trim();
  if (!id || !name) return null;
  return {
    id,
    name,
    group: readGroup(raw.group),
    size: asString(raw.size).trim(),
    type: asString(raw.type).trim(),
    alignment: asString(raw.alignment).trim(),
    ac: asString(raw.ac).trim(),
    hp: readHitPoints(raw.hp),
    speed: asString(raw.speed).trim(),
    initiative: readInitiative(raw.initiative),
    abilities: readAbilities(raw.abilities),
    skills: asString(raw.skills).trim(),
    resistances: asString(raw.resistances).trim(),
    vulnerabilities: asString(raw.vulnerabilities).trim(),
    immunities: readImmunities(raw.immunities),
    gear: asString(raw.gear).trim(),
    senses: asString(raw.senses).trim(),
    languages: asString(raw.languages).trim(),
    cr: asString(raw.cr).trim(),
    traits: readEntries(raw.traits),
    actions: readEntries(raw.actions),
    bonusActions: readEntries(raw.bonusActions),
    reactions: readEntries(raw.reactions),
    legendaryActions: readEntries(raw.legendaryActions),
  };
}

let cache: Monster[] | null = null;

export function bundledMonsters(): Monster[] {
  if (!cache) {
    const monsters: Monster[] = [];
    const seen = new Set<string>();
    for (const entry of rawMonsters) {
      const monster = normalizeMonster(entry);
      if (!monster) continue;
      const key = monsterKey(monster);
      if (seen.has(key)) continue;
      seen.add(key);
      monsters.push(monster);
    }
    cache = monsters;
  }
  return cache;
}

export function readMonsters(value: unknown): Monster[] {
  if (!Array.isArray(value)) return [];
  const monsters: Monster[] = [];
  for (const entry of value) {
    const monster = normalizeMonster(entry);
    if (monster) monsters.push(monster);
  }
  return monsters;
}
