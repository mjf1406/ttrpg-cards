import { describe, expect, test } from "vite-plus/test";

import {
  classOptionsFrom,
  fightingStylesFrom,
  mergeClassOptions,
  normalizeClassOption,
} from "./catalog";
import { isOptionGroup, optionLevel } from "./types";

const rawClasses = [
  {
    name: "Warlock",
    options: [
      {
        id: "agonizing-blast",
        name: "Agonizing Blast",
        prerequisite: "Level 2+ Warlock, a Warlock Cantrip That Deals Damage",
        description: "Add your Charisma modifier.",
        repeatable: true,
      },
    ],
  },
  {
    name: "Sorcerer",
    options: [
      {
        id: "careful-spell",
        name: "Careful Spell",
        cost: "1 Sorcery Point",
        description: "Protect some creatures.",
      },
    ],
  },
  {
    name: "Fighter",
    options: [{ id: "ignored", name: "Not an option list" }],
  },
];

describe("class option catalog", () => {
  test("reads invocations and metamagic, and skips other classes", () => {
    const options = classOptionsFrom(rawClasses);
    expect(options.map((option) => option.group)).toEqual(["Eldritch Invocation", "Metamagic"]);
    expect(options.every((option) => isOptionGroup(option.group))).toBe(true);
    const blast = options.find((option) => option.id === "agonizing-blast");
    expect(blast?.className).toBe("Warlock");
    expect(blast?.repeatable).toBe(true);
    expect(optionLevel(blast!)).toBe(2);
    expect(optionLevel(options[1]!)).toBeNull();
  });

  test("maps fighting style feats into the same shape", () => {
    const styles = fightingStylesFrom([
      {
        id: "archery",
        name: "Archery",
        category: "Fighting Style",
        description: "Bonus on ranged attacks.",
      },
      { id: "alert", name: "Alert", category: "Origin" },
    ]);
    expect(styles).toHaveLength(1);
    expect(styles[0]?.group).toBe("Fighting Style");
    const merged = mergeClassOptions(classOptionsFrom(rawClasses), styles);
    expect(merged.map((option) => option.id)).toEqual([
      "agonizing-blast",
      "careful-spell",
      "archery",
    ]);
  });

  test("drops a row with no group", () => {
    expect(normalizeClassOption({ id: "lost", name: "Lost" })).toBeNull();
  });
});
