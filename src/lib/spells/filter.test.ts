import { describe, expect, test } from "vite-plus/test";

import {
  ALL_SPELL_LEVELS,
  defaultFilters,
  filterSpells,
  nextLevelFilter,
  spellMatches,
} from "@/lib/spells/filter";
import type { Spell } from "@/lib/spells/types";

function spell(overrides: Partial<Spell>): Spell {
  return {
    name: "Fire Bolt",
    source: "SRD",
    edition: "2014",
    level: 0,
    school: "Evocation",
    ritual: false,
    concentration: false,
    castingTime: "1 action",
    range: "120 feet",
    components: "V, S",
    duration: "Instantaneous",
    description: "<p>Fire.</p>",
    atHigherLevels: "",
    classes: ["Sorcerer", "Wizard"],
    subclasses: ["Druid: Wildfire"],
    ...overrides,
  };
}

describe("spell filters", () => {
  test("starts on the 2024 SRD", () => {
    expect(defaultFilters().edition).toBe("2024");
    expect(defaultFilters().source).toBe("SRD");
  });

  const spells = [
    spell({}),
    spell({
      name: "Cure Wounds",
      level: 1,
      school: "Evocation",
      classes: ["Cleric"],
      edition: "2024",
      subclasses: [],
    }),
    spell({
      name: "Identify",
      level: 1,
      school: "Divination",
      ritual: true,
      classes: ["Wizard"],
      edition: "unknown",
    }),
  ];

  test("matches class, level, school, and edition together", () => {
    const filters = {
      ...defaultFilters(),
      className: "Cleric",
      levels: [1],
      edition: "2024" as const,
    };
    expect(filterSpells(spells, filters).map((item) => item.name)).toEqual(["Cure Wounds"]);
  });

  test("an empty level set matches nothing", () => {
    expect(spellMatches(spells[0]!, { ...defaultFilters(), levels: [] })).toBe(false);
  });

  test("search is case-insensitive", () => {
    expect(filterSpells(spells, { ...defaultFilters(), query: "cure" })).toHaveLength(1);
  });

  test("the first click, when every level is on, keeps only that level", () => {
    const proposed = ALL_SPELL_LEVELS.filter((level) => level !== 3);
    expect(nextLevelFilter([...ALL_SPELL_LEVELS], proposed)).toEqual([3]);
  });

  test("later clicks add and remove one level", () => {
    expect(nextLevelFilter([3], [3, 5])).toEqual([3, 5]);
    expect(nextLevelFilter([3, 5], [5])).toEqual([5]);
    expect(nextLevelFilter([5], [])).toEqual([]);
  });
});
