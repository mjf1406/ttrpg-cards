import { describe, expect, test } from "vite-plus/test";

import { sortDeckKeys } from "@/lib/spells/sortDeck";
import { spellKey, type Spell } from "@/lib/spells/types";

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
    classes: ["Sorcerer"],
    subclasses: [],
    ...overrides,
  };
}

const bolt = spell({ name: "Fire Bolt", level: 0, school: "Evocation" });
const alarm = spell({ name: "Alarm", level: 1, school: "Abjuration" });
const aid = spell({ name: "Aid", level: 2, school: "Abjuration" });
const fireball = spell({ name: "Fireball", level: 3, school: "Evocation" });
const spells = [fireball, aid, alarm, bolt];
const byKey = new Map(spells.map((item) => [spellKey(item), item]));
const keys = [...byKey.keys(), "missing-key"];
const schoolName = (school: string) => (school === "Evocation" ? "Zed" : "Abe");

describe("sortDeckKeys", () => {
  test("sorts level from low to high, then name", () => {
    expect(sortDeckKeys(keys, byKey, "level-asc", schoolName, "en")).toEqual([
      spellKey(bolt),
      spellKey(alarm),
      spellKey(aid),
      spellKey(fireball),
      "missing-key",
    ]);
  });

  test("sorts level from high to low and keeps name order inside a level", () => {
    const shield = spell({ name: "Shield", level: 1, school: "Abjuration" });
    const map = new Map(byKey);
    map.set(spellKey(shield), shield);
    expect(
      sortDeckKeys(
        [spellKey(shield), spellKey(alarm), spellKey(fireball)],
        map,
        "level-desc",
        schoolName,
        "en",
      ),
    ).toEqual([spellKey(fireball), spellKey(alarm), spellKey(shield)]);
  });

  test("sorts names from A to Z and from Z to A", () => {
    expect(sortDeckKeys(keys, byKey, "name-asc", schoolName, "en").slice(0, 4)).toEqual([
      spellKey(aid),
      spellKey(alarm),
      spellKey(bolt),
      spellKey(fireball),
    ]);
    expect(sortDeckKeys(keys, byKey, "name-desc", schoolName, "en").slice(0, 4)).toEqual([
      spellKey(fireball),
      spellKey(bolt),
      spellKey(alarm),
      spellKey(aid),
    ]);
  });

  test("sorts by the school name, then by spell name", () => {
    expect(sortDeckKeys(keys, byKey, "school-asc", schoolName, "en").slice(0, 4)).toEqual([
      spellKey(aid),
      spellKey(alarm),
      spellKey(bolt),
      spellKey(fireball),
    ]);
    expect(sortDeckKeys(keys, byKey, "school-desc", schoolName, "en").slice(0, 4)).toEqual([
      spellKey(bolt),
      spellKey(fireball),
      spellKey(aid),
      spellKey(alarm),
    ]);
  });
});
