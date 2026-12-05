import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test";

import { readStoredJson, writeStoredJson } from "@/lib/cards/storedFilters";
import {
  ALL_SPELL_LEVELS,
  defaultFilters,
  filterSpells,
  nextLevelFilter,
  normalizeSpellFilters,
  spellMatches,
} from "@/lib/spells/filter";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import type { Spell } from "@/lib/spells/types";

function spell(overrides: Partial<Spell>): Spell {
  return {
    name: "Fire Bolt",
    source: "SRD 5.2.1",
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

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, String(value));
    },
    removeItem: (key) => {
      data.delete(key);
    },
    clear: () => {
      data.clear();
    },
    key: (index) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
  };
}

describe("spell filters", () => {
  let previous: Storage | undefined;

  beforeEach(() => {
    try {
      previous = globalThis.localStorage;
    } catch {
      previous = undefined;
    }
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: memoryStorage(),
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: previous,
    });
  });

  test("starts on the 2024 SRD", () => {
    expect(defaultFilters().edition).toBe("2024");
    expect(defaultFilters().source).toBe("SRD 5.2.1");
  });

  test("a saved 2014 edition becomes 2024", () => {
    expect(normalizeSpellFilters({ edition: "2014", source: "SRD" })).toMatchObject({
      edition: "2024",
      source: "SRD 5.2.1",
    });
  });

  test("an empty source stays empty", () => {
    expect(normalizeSpellFilters({ source: "", edition: "" })).toMatchObject({
      source: "",
      edition: "",
    });
  });

  test("saved filters survive a new read", () => {
    const filters = { ...defaultFilters(), className: "Wizard", levels: [3] };
    writeStoredJson(STORAGE_KEYS.spellBrowse, filters);
    expect(readStoredJson(STORAGE_KEYS.spellBrowse, defaultFilters, normalizeSpellFilters)).toEqual(
      filters,
    );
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
