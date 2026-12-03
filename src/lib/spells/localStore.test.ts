import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test";

import { defaultAppearance } from "@/lib/spells/appearance";
import { readWorkshop, writeWorkshop, type WorkshopSnapshot } from "@/lib/spells/localStore";
import type { Spell } from "@/lib/spells/types";
import { STORAGE_KEYS } from "@/lib/storageKeys";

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

describe("workshop storage", () => {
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

  test("a preset keeps card settings, paper, and cut lines", () => {
    const appearance = {
      ...defaultAppearance(),
      size: "tarot" as const,
      fontSize: "large" as const,
    };
    const snapshot: WorkshopSnapshot = {
      keys: [],
      appearance,
      lists: [],
      presets: [
        {
          name: "Table",
          appearance,
          print: {
            paperId: "a4",
            orientation: "landscape",
            cutMarks: false,
            backOffsetMm: { x: 0, y: 0 },
          },
        },
      ],
      customs: [],
      catalog: null,
    };
    writeWorkshop(snapshot);
    const loaded = readWorkshop();
    expect(loaded.presets).toHaveLength(1);
    expect(loaded.presets[0]?.name).toBe("Table");
    expect(loaded.presets[0]?.appearance.size).toBe("tarot");
    expect(loaded.presets[0]?.appearance.fontSize).toBe("large");
    expect(loaded.presets[0]?.print).toEqual({
      paperId: "a4",
      orientation: "landscape",
      cutMarks: false,
      backOffsetMm: { x: 0, y: 0 },
    });
    expect(loaded.appearance.size).toBe("tarot");
  });

  test("a custom spell stays on the device", () => {
    const spell: Spell = {
      name: "Moon Lance",
      source: "Custom",
      edition: "unknown",
      level: 1,
      school: "Evocation",
      ritual: false,
      concentration: false,
      castingTime: "1 action",
      range: "60 feet",
      components: "V, S",
      duration: "Instantaneous",
      description: "<p>A lance of moonlight.</p>",
      atHigherLevels: "",
      classes: ["Wizard"],
      subclasses: [],
    };
    const snapshot: WorkshopSnapshot = {
      keys: [],
      appearance: defaultAppearance(),
      lists: [],
      presets: [],
      customs: [spell],
      catalog: null,
    };
    writeWorkshop(snapshot);
    const loaded = readWorkshop();
    expect(loaded.customs).toHaveLength(1);
    expect(loaded.customs[0]?.name).toBe("Moon Lance");
    expect(loaded.customs[0]?.school).toBe("Evocation");
    expect(loaded.customs[0]?.classes).toEqual(["Wizard"]);
  });

  test("old workshop data loads with no presets", () => {
    localStorage.setItem(
      STORAGE_KEYS.spellWorkshop,
      JSON.stringify({ keys: ["2014\u0000Fire Bolt"], lists: [] }),
    );
    const loaded = readWorkshop();
    expect(loaded.presets).toEqual([]);
    expect(loaded.keys).toEqual(["2014\u0000Fire Bolt"]);
  });
});
