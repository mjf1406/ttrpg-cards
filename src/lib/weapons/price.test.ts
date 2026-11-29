import { describe, expect, test } from "vite-plus/test";

import { itemPrice, priceBandFor } from "./price";

const labels = { gp: "GP", priceless: "Priceless" };

describe("item price", () => {
  test("RAW uses the rarity table", () => {
    expect(itemPrice({ rarity: "Rare", priceBand: "major" }, "raw", labels)).toBe("4,000 GP");
    expect(itemPrice({ rarity: "Artifact", priceBand: "wondrous" }, "raw", labels)).toBe(
      "Priceless",
    );
  });

  test("a rarity range shows the low and high price", () => {
    expect(
      itemPrice({ rarity: "Uncommon, Rare, Very Rare", priceBand: "minor" }, "raw", labels),
    ).toBe("400–40,000 GP");
  });

  test("Homebrew uses the item band", () => {
    expect(itemPrice({ rarity: "Common", priceBand: "minor" }, "homebrew", labels)).toBe("50 GP");
    expect(itemPrice({ rarity: "Uncommon", priceBand: "major" }, "homebrew", labels)).toBe(
      "305 GP",
    );
    expect(itemPrice({ rarity: "Legendary", priceBand: "wondrous" }, "homebrew", labels)).toBe(
      "500,000 GP",
    );
    expect(itemPrice({ rarity: "Artifact", priceBand: "major" }, "homebrew", labels)).toBe(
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
