export const CARD_FACES = ["spell", "scroll"] as const;
export type CardFaceMode = (typeof CARD_FACES)[number];

export const SCROLL_PRICES = ["raw", "homebrew"] as const;
export type ScrollPriceMode = (typeof SCROLL_PRICES)[number];

export const SCROLL_RARITIES = ["Common", "Uncommon", "Rare", "Very Rare", "Legendary"] as const;
export type ScrollRarity = (typeof SCROLL_RARITIES)[number];

export type RawScroll = {
  rarity: ScrollRarity;
  saveDc: number;
  attackBonus: number;
  scribeGp: number;
  scribeDays: number;
  valueGp: number;
};

export type HomebrewScroll = {
  buyGp: number;
  makeGp: number;
  serviceGp: number;
  customGp: number;
};

const RAW_ROWS: ReadonlyArray<Omit<RawScroll, "valueGp">> = [
  { rarity: "Common", saveDc: 13, attackBonus: 5, scribeGp: 15, scribeDays: 1 },
  { rarity: "Common", saveDc: 13, attackBonus: 5, scribeGp: 25, scribeDays: 1 },
  { rarity: "Uncommon", saveDc: 13, attackBonus: 5, scribeGp: 100, scribeDays: 3 },
  { rarity: "Uncommon", saveDc: 15, attackBonus: 7, scribeGp: 150, scribeDays: 5 },
  { rarity: "Rare", saveDc: 15, attackBonus: 7, scribeGp: 1000, scribeDays: 10 },
  { rarity: "Rare", saveDc: 17, attackBonus: 9, scribeGp: 1500, scribeDays: 25 },
  { rarity: "Very Rare", saveDc: 17, attackBonus: 9, scribeGp: 10000, scribeDays: 40 },
  { rarity: "Very Rare", saveDc: 18, attackBonus: 10, scribeGp: 12500, scribeDays: 50 },
  { rarity: "Very Rare", saveDc: 18, attackBonus: 10, scribeGp: 15000, scribeDays: 60 },
  { rarity: "Legendary", saveDc: 19, attackBonus: 11, scribeGp: 50000, scribeDays: 120 },
];

const HOMEBREW_ROWS: readonly HomebrewScroll[] = [
  { buyGp: 8, makeGp: 4, serviceGp: 6, customGp: 10 },
  { buyGp: 13, makeGp: 7, serviceGp: 10, customGp: 17 },
  { buyGp: 125, makeGp: 63, serviceGp: 94, customGp: 157 },
  { buyGp: 250, makeGp: 125, serviceGp: 188, customGp: 313 },
  { buyGp: 1250, makeGp: 625, serviceGp: 938, customGp: 1563 },
  { buyGp: 2500, makeGp: 1250, serviceGp: 1875, customGp: 3125 },
  { buyGp: 7500, makeGp: 3750, serviceGp: 5625, customGp: 9375 },
  { buyGp: 12500, makeGp: 6250, serviceGp: 9375, customGp: 15625 },
  { buyGp: 25000, makeGp: 12500, serviceGp: 18750, customGp: 31250 },
  { buyGp: 125000, makeGp: 62500, serviceGp: 46875, customGp: 156250 },
];

export function isCardFace(value: unknown): value is CardFaceMode {
  return (CARD_FACES as readonly string[]).includes(String(value));
}

export function isScrollPrice(value: unknown): value is ScrollPriceMode {
  return (SCROLL_PRICES as readonly string[]).includes(String(value));
}

export function rarityMessageKey(rarity: ScrollRarity): string {
  return `rarity_${rarity.replaceAll(" ", "")}`;
}

function rowAt<T>(rows: readonly T[], level: number): T | null {
  if (!Number.isInteger(level) || level < 0 || level >= rows.length) return null;
  return rows[level] ?? null;
}

/** RAW scroll value is twice the scribe cost. */
export function rawScroll(level: number): RawScroll | null {
  const row = rowAt(RAW_ROWS, level);
  if (!row) return null;
  return { ...row, valueGp: row.scribeGp * 2 };
}

export function homebrewScroll(level: number): HomebrewScroll | null {
  return rowAt(HOMEBREW_ROWS, level);
}

/** Extra table rows under the class line. Homebrew adds the work line. */
export function scrollFooterRows(mode: ScrollPriceMode): number {
  return mode === "homebrew" ? 3 : 2;
}

/** Inches the scroll price table adds below the normal footer line. */
export function scrollFooterInsetIn(footerPt: number, lineHeight: number, rows = 2): number {
  const rowIn = (footerPt * lineHeight) / 72;
  const bordersIn = (rows + 1) / 96;
  return rowIn * rows + bordersIn;
}

type ScrollChrome = {
  statsPt: number;
  bodyPt: number;
  footerPt: number;
  lineHeight: number;
};

/**
 * Inches the description must leave free on a scroll card.
 * Later cards drop the stat block, so that space covers a normal higher-levels block.
 */
export function scrollDescriptionChromeIn(
  metrics: ScrollChrome,
  rows: number,
  higherIn: number,
  showStats = true,
): number {
  const line = (pt: number) => (pt * metrics.lineHeight) / 72;
  const headerIn = 0.14 * 2 + 0.05 * 2;
  const borderIn = 2 / 96;
  const bodyPadIn = 0.06 * 2;
  const statsIn = showStats ? line(metrics.statsPt) * 4 + 0.02 + 0.05 + 0.04 : 0;
  const footerLineIn = line(metrics.footerPt) + 0.04 + 0.05 + 1 / 96;
  const tableIn = scrollFooterInsetIn(metrics.footerPt, metrics.lineHeight, rows);
  const laterCardCreditIn = Math.max(0, statsIn - line(metrics.bodyPt));
  const higherReserveIn = Math.max(0, higherIn + (higherIn > 0 ? 0.04 : 0) - laterCardCreditIn);
  return headerIn + borderIn + bodyPadIn + statsIn + footerLineIn + tableIn + higherReserveIn;
}
