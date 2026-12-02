import { describe, expect, test } from "vite-plus/test";

import rawItems from "@/jsons/magic-items.json" with { type: "json" };

import { normalizeWeapon, weaponsFrom } from "./catalog";

describe("weapon catalog", () => {
  test("keeps every named row from the magic item file", () => {
    const weapons = weaponsFrom(rawItems);
    expect(weapons.length).toBe(rawItems.length);
    expect(weapons.some((weapon) => weapon.category === "Armor")).toBe(true);
    expect(weapons.some((weapon) => weapon.category === "Weapon")).toBe(true);
    expect(new Set(weapons.map((weapon) => weapon.id)).size).toBe(weapons.length);
  });

  test("drops a row with no category", () => {
    expect(normalizeWeapon({ category: "", id: "plate", name: "Plate" })).toBeNull();
  });
});
