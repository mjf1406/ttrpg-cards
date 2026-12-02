import { describe, expect, test } from "vite-plus/test";

import { normalizeWeapon, weaponsFrom } from "./catalog";

const rawItems = [
  { id: "plate", name: "Plate Armor", category: "Armor" },
  { id: "longsword", name: "Longsword", category: "Weapon" },
];

describe("weapon catalog", () => {
  test("keeps every named row", () => {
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
