import { describe, expect, test } from "vite-plus/test";

import { monsterBodyHtml, type MonsterBodyLabels } from "./html";
import type { Monster } from "./types";

const labels: MonsterBodyLabels = {
  skills: "Skills",
  resistances: "Resistances",
  vulnerabilities: "Vulnerabilities",
  immunities: "Immunities",
  gear: "Gear",
  senses: "Senses",
  languages: "Languages",
  traits: "Traits",
  actions: "Actions",
  bonusActions: "Bonus Actions",
  reactions: "Reactions",
  legendaryActions: "Legendary Actions",
  abilities: ["Str", "Dex", "Con", "Int", "Wis", "Cha"],
};

const monster: Monster = {
  id: "aboleth",
  name: "Aboleth",
  group: "monster",
  size: "Large",
  type: "Aberration",
  alignment: "Lawful Evil",
  ac: "17",
  hp: { average: 150, formula: "20d10 + 40" },
  speed: "10 ft., Swim 40 ft.",
  initiative: "+7",
  abilities: {
    str: { score: 21, mod: 5, save: 5 },
    dex: { score: 9, mod: -1, save: 3 },
    con: { score: 15, mod: 2, save: 6 },
    int: { score: 18, mod: 4, save: 8 },
    wis: { score: 15, mod: 2, save: 6 },
    cha: { score: 18, mod: 4, save: 4 },
  },
  skills: "History +12",
  resistances: "",
  vulnerabilities: "",
  immunities: "Charmed",
  gear: "",
  senses: "Darkvision 120 ft.",
  languages: "Deep Speech",
  cr: "10",
  traits: [{ name: "Amphibious", text: "The aboleth can breathe air and water." }],
  actions: [{ name: "Multiattack", text: "The aboleth makes two Tentacle attacks." }],
  bonusActions: [],
  reactions: [],
  legendaryActions: [],
};

describe("monster card text", () => {
  test("puts the ability table before trait text", () => {
    const html = monsterBodyHtml(monster, labels);
    const tableAt = html.indexOf("<table>");
    const scoreAt = html.indexOf("21 (+5)");
    const traitAt = html.indexOf("Amphibious");
    expect(tableAt).toBeGreaterThanOrEqual(0);
    expect(scoreAt).toBeGreaterThan(tableAt);
    expect(html.indexOf("History +12")).toBeGreaterThan(scoreAt);
    expect(traitAt).toBeGreaterThan(html.indexOf("History +12"));
    expect(html.indexOf(">Actions<")).toBeGreaterThan(traitAt);
    expect(html).not.toContain("Reactions");
    expect(html).not.toContain("Resistances");
  });
});
