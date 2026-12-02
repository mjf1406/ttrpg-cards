import {
  PRICE_BANDS,
  WEAPON_RARITIES,
  type PriceBand,
  type WeaponRarity,
} from "@/lib/weapons/types";

export type ItemPriceTable = {
  raw: Record<WeaponRarity, number | null>;
  homebrew: Record<WeaponRarity, Record<PriceBand, number | null>>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAmount(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function readRaw(value: unknown): ItemPriceTable["raw"] | null {
  if (!isRecord(value)) return null;
  const raw = {} as ItemPriceTable["raw"];
  for (const rarity of WEAPON_RARITIES) {
    const amount = value[rarity];
    if (!isAmount(amount)) return null;
    raw[rarity] = amount;
  }
  return raw;
}

function readHomebrew(value: unknown): ItemPriceTable["homebrew"] | null {
  if (!isRecord(value)) return null;
  const homebrew = {} as ItemPriceTable["homebrew"];
  for (const rarity of WEAPON_RARITIES) {
    const row = value[rarity];
    if (!isRecord(row)) return null;
    const bands = {} as ItemPriceTable["homebrew"][WeaponRarity];
    for (const band of PRICE_BANDS) {
      const amount = row[band];
      if (!isAmount(amount)) return null;
      bands[band] = amount;
    }
    homebrew[rarity] = bands;
  }
  return homebrew;
}

export function readItemPrices(raw: unknown): ItemPriceTable {
  if (!isRecord(raw)) {
    throw new Error("Item prices are not an object");
  }
  const table = readRaw(raw.raw);
  const homebrew = readHomebrew(raw.homebrew);
  if (!table || !homebrew) {
    throw new Error("Item prices are incomplete");
  }
  return { raw: table, homebrew };
}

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

function amount(
  prices: ItemPriceTable,
  mode: PriceMode,
  rarity: WeaponRarity,
  band: PriceBand,
): number | null {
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
  prices: ItemPriceTable,
): string {
  const values = knownRarities(item.rarity).map((rarity) =>
    amount(prices, mode, rarity, item.priceBand),
  );
  if (values.length === 0) return "";
  if (values.every((value) => value === null)) return labels.priceless;
  const numbers = values.filter((value): value is number => value !== null);
  const low = Math.min(...numbers);
  const high = Math.max(...numbers);
  if (low === high) return gp(low, labels.gp);
  return `${low.toLocaleString("en-US")}–${gp(high, labels.gp)}`;
}
