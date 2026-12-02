import { describe, expect, test } from "vite-plus/test";

import rawMonsters from "@/jsons/monsters.json" with { type: "json" };

import { monstersFrom, normalizeMonster } from "./catalog";
import { isCreatureType, isMonsterGroup } from "./types";

describe("monster catalog", () => {
  test("keeps every named row from the monster file", () => {
    const monsters = monstersFrom(rawMonsters);
    expect(monsters.length).toBe(rawMonsters.length);
    expect(new Set(monsters.map((monster) => monster.id)).size).toBe(monsters.length);
    expect(monsters.every((monster) => isCreatureType(monster.type))).toBe(true);
    expect(monsters.every((monster) => isMonsterGroup(monster.group))).toBe(true);
    expect(monsters.some((monster) => monster.group === "animal")).toBe(true);
    const aboleth = monsters.find((monster) => monster.id === "aboleth");
    expect(aboleth?.abilities.str.score).toBe(21);
    expect(aboleth?.cr).toBe("10");
  });

  test("drops a row with no name", () => {
    expect(normalizeMonster({ id: "lost", name: "" })).toBeNull();
  });
});
