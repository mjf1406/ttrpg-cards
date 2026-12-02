import { describe, expect, test } from "vite-plus/test";

import { itemPrice, priceBandFor, type ItemPriceTable } from "./price";

const labels = { gp: "GP", priceless: "Priceless" };

const prices: ItemPriceTable = {
  raw: {
    Common: 100,
    Uncommon: 400,
    Rare: 4000,
    "Very Rare": 40000,
    Legendary: 200000,
    Artifact: null,
  },
  homebrew: {
    Common: { minor: 50, major: 75, wondrous: 100 },
    Uncommon: { minor: 110, major: 305, wondrous: 500 },
    Rare: { minor: 510, major: 2755, wondrous: 5000 },
    "Very Rare": { minor: 5100, major: 27500, wondrous: 50000 },
    Legendary: { minor: 51000, major: 275500, wondrous: 500000 },
    Artifact: { minor: null, major: null, wondrous: null },
  },
};

describe("item price", () => {
  test("RAW uses the rarity table", () => {
    expect(itemPrice({ rarity: "Rare", priceBand: "major" }, "raw", labels, prices)).toBe(
      "4,000 GP",
    );
    expect(itemPrice({ rarity: "Artifact", priceBand: "wondrous" }, "raw", labels, prices)).toBe(
      "Priceless",
    );
  });

  test("a rarity range shows the low and high price", () => {
    expect(
      itemPrice({ rarity: "Uncommon, Rare, Very Rare", priceBand: "minor" }, "raw", labels, prices),
    ).toBe("400–40,000 GP");
  });

  test("Homebrew uses the item band", () => {
    expect(itemPrice({ rarity: "Common", priceBand: "minor" }, "homebrew", labels, prices)).toBe(
      "50 GP",
    );
    expect(itemPrice({ rarity: "Uncommon", priceBand: "major" }, "homebrew", labels, prices)).toBe(
      "305 GP",
    );
    expect(
      itemPrice({ rarity: "Legendary", priceBand: "wondrous" }, "homebrew", labels, prices),
    ).toBe("500,000 GP");
    expect(itemPrice({ rarity: "Artifact", priceBand: "major" }, "homebrew", labels, prices)).toBe(
      "Priceless",
    );
  });

  test("the band follows the item kind", () => {
    expect(priceBandFor({ category: "Wondrous Item", typeLine: "Wondrous Item, Rare" })).toBe(
      "wondrous",
    );
    expect(priceBandFor({ category: "Potion", typeLine: "Potion, Common" })).toBe("minor");
    expect(
      priceBandFor({
        category: "Weapon",
        typeLine: "Weapon (Any Ammunition), Uncommon",
      }),
    ).toBe("minor");
    expect(priceBandFor({ category: "Armor", typeLine: "Armor (plate), Uncommon" })).toBe("major");
  });
});
