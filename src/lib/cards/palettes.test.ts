import { describe, expect, test } from "vite-plus/test";

import { normalizeSharedAppearance } from "@/lib/cards/appearance";
import {
  applyMapChoice,
  editMapColor,
  loadMapPalette,
  type MapPaletteState,
} from "@/lib/cards/palettes";
import { normalizeAppearance } from "@/lib/spells/localStore";
import {
  DEFAULT_SCHOOL_COLORS,
  SCHOOL_PALETTE_IDS,
  SCHOOL_PALETTES,
} from "@/lib/spells/appearance";
import { SPELL_SCHOOLS } from "@/lib/spells/types";
import {
  DEFAULT_RARITY_COLORS,
  normalizeWeaponAppearance,
  rarityPreset,
} from "@/lib/weapons/appearance";

const PRESETS = [
  { id: "classic" as const, colors: { a: "#111111", b: "#222222" } },
  { id: "vivid" as const, colors: { a: "#ff0000", b: "#00ff00" } },
];

describe("color sets", () => {
  test("a known color map selects that set", () => {
    const loaded = loadMapPalette(
      ["a", "b"] as const,
      ["classic", "vivid"] as const,
      PRESETS,
      PRESETS[1]?.colors,
      undefined,
      undefined,
      PRESETS[0].colors,
    );
    expect(loaded.palette).toBe("vivid");
  });

  test("an edited map selects Custom and survives a switch away and back", () => {
    const start: MapPaletteState<"a" | "b", "classic" | "vivid"> = {
      palette: "classic",
      colors: { ...PRESETS[0].colors },
      customColors: { ...PRESETS[0].colors },
    };
    const edited = editMapColor(start, "a", "#abcdef");
    expect(edited.palette).toBe("custom");
    const away = applyMapChoice(edited, "vivid", PRESETS);
    expect(away.palette).toBe("vivid");
    expect(away.colors.a).toBe("#ff0000");
    expect(away.customColors.a).toBe("#abcdef");
    const back = applyMapChoice(away, "custom", PRESETS);
    expect(back.colors.a).toBe("#abcdef");
    expect(back.colors.b).toBe("#222222");
  });

  test("an old spell save with edited school colors becomes Custom", () => {
    const loaded = normalizeAppearance({
      schoolColors: { ...DEFAULT_SCHOOL_COLORS, Abjuration: "#112233" },
    });
    expect(loaded.schoolPalette).toBe("custom");
    expect(loaded.customSchoolColors.Abjuration).toBe("#112233");
    const away = normalizeAppearance({
      ...loaded,
      schoolPalette: "classic",
      schoolColors: DEFAULT_SCHOOL_COLORS,
    });
    expect(away.schoolPalette).toBe("classic");
    expect(away.customSchoolColors.Abjuration).toBe("#112233");
    expect(away.schoolColors.Abjuration).toBe(DEFAULT_SCHOOL_COLORS.Abjuration);
  });

  test("the colorblind school set uses the Wong palette", () => {
    const colorblind = SCHOOL_PALETTES.find((item) => item.id === "colorblind");
    expect(colorblind?.colors.Abjuration).toBe("#0072b2");
    expect(colorblind?.colors.Necromancy).toBe("#009e73");
    expect(SCHOOL_PALETTE_IDS).toContain("jewel");
    expect(SPELL_SCHOOLS).toHaveLength(8);
  });
});

describe("card looks", () => {
  test("a missing or unknown look loads as Classic", () => {
    expect(normalizeSharedAppearance({}).look).toBe("classic");
    expect(normalizeSharedAppearance({ look: "bogus" }).look).toBe("classic");
    expect(normalizeAppearance({ look: "nope" }).look).toBe("classic");
  });

  test("custom look values load back with the same numbers and colors", () => {
    const customLook = {
      paper: "#abcdef",
      ink: "#111111",
      radius: 4,
      header: "line" as const,
      nameCase: "normal" as const,
      border: "double" as const,
    };
    expect(normalizeSharedAppearance({ look: "custom", customLook }).customLook).toEqual(
      customLook,
    );
    expect(
      normalizeSharedAppearance({ customLook: { ...customLook, radius: 40 } }).customLook.radius,
    ).toBe(24);
  });

  test("a missing color place follows the look", () => {
    expect(normalizeSharedAppearance({}).colorPlace).toBe("header");
    expect(normalizeSharedAppearance({ look: "modern" }).colorPlace).toBe("circles");
    expect(normalizeSharedAppearance({ look: "ledger" }).colorPlace).toBe("circles");
    expect(normalizeSharedAppearance({ look: "night" }).colorPlace).toBe("header");
    expect(
      normalizeSharedAppearance({
        look: "custom",
        customLook: { header: "plain" },
      }).colorPlace,
    ).toBe("circles");
    expect(
      normalizeSharedAppearance({
        look: "custom",
        customLook: { header: "line" },
      }).colorPlace,
    ).toBe("circles");
  });

  test("a saved circles place loads back as circles", () => {
    expect(normalizeSharedAppearance({ look: "classic", colorPlace: "circles" }).colorPlace).toBe(
      "circles",
    );
    expect(normalizeAppearance({ look: "parchment", colorPlace: "circles" }).colorPlace).toBe(
      "circles",
    );
  });
});

describe("weapon color sets", () => {
  test("new game sets use the published colors", () => {
    expect(rarityPreset("pathfinder").light.Uncommon).toBe("#98513d");
    expect(rarityPreset("pathfinder").light["Very Rare"]).toBe("#002664");
    expect(rarityPreset("pathfinder").light.Artifact).toBe("#54166e");
    expect(rarityPreset("genshin").light.Common).toBe("#73757b");
    expect(rarityPreset("genshin").light.Legendary).toBe("#b77328");
    expect(rarityPreset("magic").light.Common).toBe("#1a1718");
    expect(rarityPreset("magic").light.Rare).toBe("#a58e4a");
    expect(rarityPreset("magic").light.Legendary).toBe("#bf4427");
  });

  test("a custom rarity set survives a switch to D&D and back", () => {
    const edited = normalizeWeaponAppearance({
      rarityColors: { ...DEFAULT_RARITY_COLORS, Rare: "#112233" },
    });
    expect(edited.rarityPalette).toBe("custom");
    expect(edited.customRarityColors.Rare).toBe("#112233");
    const dnd = normalizeWeaponAppearance({
      ...edited,
      rarityPalette: "dnd",
      rarityColors: { ...DEFAULT_RARITY_COLORS },
    });
    expect(dnd.rarityPalette).toBe("dnd");
    expect(dnd.rarityColors.Rare).toBe(DEFAULT_RARITY_COLORS.Rare);
    expect(dnd.customRarityColors.Rare).toBe("#112233");
    const back = normalizeWeaponAppearance({
      ...dnd,
      rarityPalette: "custom",
      rarityColors: dnd.customRarityColors,
    });
    expect(back.rarityPalette).toBe("custom");
    expect(back.rarityColors.Rare).toBe("#112233");
  });
});
