import prices from "@/jsons/item-prices.json" with { type: "json" };

import {
  PRICE_BANDS,
  WEAPON_RARITIES,
  type PriceBand,
  type WeaponRarity,
} from "@/lib/weapons/types";

export const PRICE_MODES = ["raw", "homebrew"] as const;
export type PriceMode = (typeof PRICE_MODES)[number];

const MINOR_CATEGORIES = new Set(["Potion", "Scroll", "Ammunition"]);

export function isPriceMode(value: unknown): value is PriceMode {
  return (PRICE_MODES as readonly string[]).includes(String(value));
}

export function isPriceBand(value: unknown): value is PriceBand {
  return (PRICE_BANDS as readonly string[]).includes(String(value));
}

/** Consumables use the minor column. Wondrous items use the wondrous column. */
export function priceBandFor(item: { category: string; typeLine: string }): PriceBand {
  if (item.category === "Wondrous Item") return "wondrous";
  if (MINOR_CATEGORIES.has(item.category) || /Ammunition/i.test(item.typeLine)) return "minor";
  return "major";
}

function knownRarities(rarity: string): WeaponRarity[] {
  const found: WeaponRarity[] = [];
  for (const part of rarity.split(",")) {
    const name = part.trim();
    if (!(WEAPON_RARITIES as readonly string[]).includes(name)) continue;
    if (!found.includes(name as WeaponRarity)) found.push(name as WeaponRarity);
  }
  return found;
}

function amount(mode: PriceMode, rarity: WeaponRarity, band: PriceBand): number | null {
  if (mode === "raw") return prices.raw[rarity];
  return prices.homebrew[rarity][band];
}

function gp(value: number, unit: string): string {
  return `${value.toLocaleString("en-US")} ${unit}`;
}

export function itemPrice(
  item: { rarity: string; priceBand: PriceBand },
  mode: PriceMode,
  labels: { gp: string; priceless: string },
): string {
  const values = knownRarities(item.rarity).map((rarity) => amount(mode, rarity, item.priceBand));
  if (values.length === 0) return "";
  if (values.every((value) => value === null)) return labels.priceless;
  const numbers = values.filter((value): value is number => value !== null);
  const low = Math.min(...numbers);
  const high = Math.max(...numbers);
  if (low === high) return gp(low, labels.gp);
  return `${low.toLocaleString("en-US")}–${gp(high, labels.gp)}`;
}
