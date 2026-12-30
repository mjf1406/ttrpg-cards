import { describe, expect, test } from "vite-plus/test";

import { fillChrome } from "@/lib/cards/contrast";

import {
  DARK_RARITY_COLORS,
  DEFAULT_RARITY_COLORS,
  RARITY_PRESETS,
  activeRarityPreset,
  defaultWeaponAppearance,
  normalizeWeaponAppearance,
  rarityAccents,
} from "./appearance";
import type { WeaponRarity } from "./types";

const DARK_INK = "#1c1917";
const LIGHT_INK = "#ffffff";
const DARK_TEXT: WeaponRarity[] = ["Uncommon", "Rare", "Legendary", "Artifact"];
const LIGHT_TEXT: WeaponRarity[] = ["Common", "Very Rare"];

describe("rarity colors", () => {
  test("light mode uses the D&D colors", () => {
    expect(DEFAULT_RARITY_COLORS).toEqual({
      Common: "#242527",
      Uncommon: "#1fc219",
      Rare: "#4990e2",
      "Very Rare": "#9810e0",
      Legendary: "#fea227",
      Artifact: "#be8972",
    });
  });

  test("dark mode eases the D&D colors", () => {
    expect(DARK_RARITY_COLORS).toEqual({
      Common: "#242527",
      Uncommon: "#1da318",
      Rare: "#71a8e8",
      "Very Rare": "#af45e7",
      Legendary: "#d48824",
      Artifact: "#9f7461",
    });
  });

  test("ink follows the fill", () => {
    for (const rarity of DARK_TEXT) {
      expect(fillChrome(DEFAULT_RARITY_COLORS[rarity]).ink).toBe(DARK_INK);
    }
    for (const rarity of LIGHT_TEXT) {
      expect(fillChrome(DEFAULT_RARITY_COLORS[rarity]).ink).toBe(LIGHT_INK);
      expect(fillChrome(DARK_RARITY_COLORS[rarity]).ink).toBe(LIGHT_INK);
    }
    expect(fillChrome(DEFAULT_RARITY_COLORS.Common).edge).toBe("transparent");
    expect(fillChrome(DEFAULT_RARITY_COLORS.Rare).edge).toBe("transparent");
  });

  test("a stored legacy color becomes the new light default", () => {
    const appearance = normalizeWeaponAppearance({
      rarityColors: { Common: "#6b7280", Rare: "#112233" },
    });
    expect(appearance.rarityColors.Common).toBe("#242527");
    expect(appearance.rarityColors.Rare).toBe("#112233");
    expect(appearance.rarityColors.Uncommon).toBe(DEFAULT_RARITY_COLORS.Uncommon);
  });

  test("a custom light color is used in both themes", () => {
    expect(rarityAccents("Rare", "#112233")).toEqual({ light: "#112233", dark: "#112233" });
    const wow = RARITY_PRESETS.find((preset) => preset.id === "wow");
    expect(wow).toBeDefined();
    if (!wow) return;
    expect(rarityAccents("Rare", "#0070dd")).toEqual({
      light: "#0070dd",
      dark: wow.dark.Rare,
    });
  });

  test("a game preset selects that palette", () => {
    expect(activeRarityPreset(DEFAULT_RARITY_COLORS)).toBe("dnd");
    const diablo = RARITY_PRESETS.find((preset) => preset.id === "diablo");
    expect(diablo).toBeDefined();
    if (!diablo) return;
    expect(activeRarityPreset(diablo.light)).toBe("diablo");
    expect(rarityAccents("Rare", diablo.light.Rare)).toEqual({
      light: diablo.light.Rare,
      dark: diablo.dark.Rare,
    });
    expect(activeRarityPreset({ ...diablo.light, Rare: "#112233" })).toBeNull();
  });
});

describe("rarity mark mode", () => {
  test("defaults to the initial letter", () => {
    expect(normalizeWeaponAppearance({}).rarityMark).toBe("letter");
    expect(defaultWeaponAppearance().rarityMark).toBe("letter");
  });

  test("stores icon mode and falls back when unknown", () => {
    expect(normalizeWeaponAppearance({ rarityMark: "icon" }).rarityMark).toBe("icon");
    expect(normalizeWeaponAppearance({ rarityMark: "glyph" }).rarityMark).toBe("letter");
  });
});
