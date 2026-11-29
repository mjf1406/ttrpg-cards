import { describe, expect, test } from "vite-plus/test";

import {
  homebrewScroll,
  rawScroll,
  scrollDescriptionChromeIn,
  scrollFooterInsetIn,
  scrollFooterRows,
} from "./scrollPrice";

describe("scroll price", () => {
  test("RAW value is twice the scribe cost", () => {
    const expected = [
      { rarity: "Common", saveDc: 13, attackBonus: 5, scribeGp: 15, scribeDays: 1, valueGp: 30 },
      { rarity: "Common", saveDc: 13, attackBonus: 5, scribeGp: 25, scribeDays: 1, valueGp: 50 },
      {
        rarity: "Uncommon",
        saveDc: 13,
        attackBonus: 5,
        scribeGp: 100,
        scribeDays: 3,
        valueGp: 200,
      },
      {
        rarity: "Uncommon",
        saveDc: 15,
        attackBonus: 7,
        scribeGp: 150,
        scribeDays: 5,
        valueGp: 300,
      },
      { rarity: "Rare", saveDc: 15, attackBonus: 7, scribeGp: 1000, scribeDays: 10, valueGp: 2000 },
      { rarity: "Rare", saveDc: 17, attackBonus: 9, scribeGp: 1500, scribeDays: 25, valueGp: 3000 },
      {
        rarity: "Very Rare",
        saveDc: 17,
        attackBonus: 9,
        scribeGp: 10000,
        scribeDays: 40,
        valueGp: 20000,
      },
      {
        rarity: "Very Rare",
        saveDc: 18,
        attackBonus: 10,
        scribeGp: 12500,
        scribeDays: 50,
        valueGp: 25000,
      },
      {
        rarity: "Very Rare",
        saveDc: 18,
        attackBonus: 10,
        scribeGp: 15000,
        scribeDays: 60,
        valueGp: 30000,
      },
      {
        rarity: "Legendary",
        saveDc: 19,
        attackBonus: 11,
        scribeGp: 50000,
        scribeDays: 120,
        valueGp: 100000,
      },
    ] as const;
    expected.forEach((row, level) => {
      expect(rawScroll(level)).toEqual(row);
    });
  });

  test("Homebrew lists buy, make, service, and custom", () => {
    const expected = [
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
    ] as const;
    expected.forEach((row, level) => {
      expect(homebrewScroll(level)).toEqual(row);
    });
  });

  test("the scroll table reserves each footer row", () => {
    const rowIn = (6.5 * 1.2) / 72;
    expect(scrollFooterRows("raw")).toBe(2);
    expect(scrollFooterRows("homebrew")).toBe(3);
    expect(scrollFooterInsetIn(6.5, 1.2, 2)).toBeCloseTo(rowIn * 2 + 3 / 96, 5);
    expect(scrollFooterInsetIn(6.5, 1.2, 3)).toBeCloseTo(rowIn * 3 + 4 / 96, 5);
    expect(scrollFooterInsetIn(5.5, 1.15)).toBeGreaterThan(0);
  });

  test("scroll chrome is taller than the old one-line footer reserve", () => {
    const chrome = scrollDescriptionChromeIn(
      { statsPt: 6.5, bodyPt: 6.5, footerPt: 5.5, lineHeight: 1.15 },
      3,
      0.3,
    );
    expect(chrome).toBeGreaterThan(1.2 + scrollFooterInsetIn(5.5, 1.15, 3));
  });

  test("a level outside 0 to 9 has no price", () => {
    expect(rawScroll(-1)).toBeNull();
    expect(rawScroll(10)).toBeNull();
    expect(rawScroll(1.5)).toBeNull();
    expect(homebrewScroll(10)).toBeNull();
  });
});
