import rawItems from "@/jsons/magic-items.json" with { type: "json" };

import { isRecord } from "@/lib/cards/appearance";
import { isPriceBand, priceBandFor } from "@/lib/weapons/price";
import {
  weaponKey,
  type MagicWeapon,
  type WeaponEntry,
  type WeaponTable,
  type WeaponVariant,
} from "@/lib/weapons/types";

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readEntries(value: unknown): WeaponEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: WeaponEntry[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const name = asString(entry.name).trim();
    const text = asString(entry.text).trim();
    if (!name && !text) continue;
    entries.push({ name, text });
  }
  return entries;
}

function readVariants(value: unknown): WeaponVariant[] {
  if (!Array.isArray(value)) return [];
  const variants: WeaponVariant[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const name = asString(entry.name).trim();
    if (!name) continue;
    variants.push({ name, rarity: asString(entry.rarity).trim() });
  }
  return variants;
}

function readTables(value: unknown): WeaponTable[] {
  if (!Array.isArray(value)) return [];
  const tables: WeaponTable[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const columns = Array.isArray(entry.columns)
      ? entry.columns.filter((column): column is string => typeof column === "string")
      : [];
    const rows = Array.isArray(entry.rows)
      ? entry.rows
          .filter((row): row is unknown[] => Array.isArray(row))
          .map((row) => row.map((cell) => (typeof cell === "string" ? cell : "")))
      : [];
    const rawNote = asString(entry.note).trim() || asString(entry.raw).trim();
    const note = /^[*†]/.test(rawNote) ? rawNote : "";
    tables.push({ name: asString(entry.name).trim(), columns, rows, ...(note ? { note } : {}) });
  }
  return tables;
}

export function normalizeWeapon(raw: unknown): MagicWeapon | null {
  if (!isRecord(raw)) return null;
  const id = asString(raw.id).trim();
  const name = asString(raw.name).trim();
  const category = asString(raw.category).trim();
  if (!id || !name || !category) return null;
  const attunement = asString(raw.attunement).trim();
  return {
    id,
    name,
    category,
    rarity: asString(raw.rarity).trim(),
    attunement: attunement || null,
    priceBand: isPriceBand(raw.priceBand)
      ? raw.priceBand
      : priceBandFor({ category, typeLine: asString(raw.typeLine) }),
    typeLine: asString(raw.typeLine).trim(),
    description: asString(raw.description),
    entries: readEntries(raw.entries),
    variants: readVariants(raw.variants),
    tables: readTables(raw.tables),
  };
}

let cache: MagicWeapon[] | null = null;

export function bundledWeapons(): MagicWeapon[] {
  if (!cache) {
    const weapons: MagicWeapon[] = [];
    const seen = new Set<string>();
    for (const entry of rawItems) {
      const weapon = normalizeWeapon(entry);
      if (!weapon) continue;
      const key = weaponKey(weapon);
      if (seen.has(key)) continue;
      seen.add(key);
      weapons.push(weapon);
    }
    cache = weapons;
  }
  return cache;
}

export function readWeapons(value: unknown): MagicWeapon[] {
  if (!Array.isArray(value)) return [];
  const weapons: MagicWeapon[] = [];
  for (const entry of value) {
    const weapon = normalizeWeapon(entry);
    if (weapon) weapons.push(weapon);
  }
  return weapons;
}
