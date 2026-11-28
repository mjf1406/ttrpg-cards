import { describe, expect, test } from "vite-plus/test";

import { assembleTable, type TableLine } from "./assembleTable";

let nextY = 800;

function line(
  x: number,
  text: string,
  cells?: [number, string][],
  extra?: { y?: number; page?: number },
): TableLine {
  nextY -= 12;
  return {
    text,
    x,
    y: extra?.y ?? nextY,
    page: extra?.page ?? 1,
    cells: cells?.map(([cellX, cellText]) => ({ x: cellX, text: cellText })) ?? null,
  };
}

describe("assembleTable", () => {
  test("keeps a short grid on one row per record", () => {
    const table = assembleTable("", [
      line(67, "header", [
        [67, "1d100"],
        [120, "Creature Type"],
        [210, "1d100"],
        [270, "Creature Type"],
      ]),
      line(67, "row", [
        [67, "01–10"],
        [120, "Aberrations"],
        [210, "51–60"],
        [270, "Fey"],
      ]),
    ]);
    expect(table.columns).toEqual(["1d100", "Creature Type", "1d100", "Creature Type"]);
    expect(table.rows).toEqual([["01–10", "Aberrations", "51–60", "Fey"]]);
  });

  test("joins wrapped cells and hyphen breaks", () => {
    const table = assembleTable("Apparatus of the Crab Levers", [
      line(67, "header", [
        [67, "Lever"],
        [98, "Up"],
        [321, "Down"],
      ]),
      line(76, "row", [
        [76, "1"],
        [98, "Legs extend, allowing the apparatus to walk and swim."],
        [321, "Legs retract, reducing the apparatus’s Speed and Swim"],
      ]),
      line(321, "Speed to 0 and making it unable to benefit from bo-"),
      line(321, "nuses to speed."),
      line(76, "row", [
        [76, "4"],
        [98, "Two claws extend from the front side of the"],
        [321, "The claws retract."],
      ]),
      line(98, "apparatus."),
    ]);
    expect(table.rows[0]).toEqual([
      "1",
      "Legs extend, allowing the apparatus to walk and swim.",
      "Legs retract, reducing the apparatus’s Speed and Swim Speed to 0 and making it unable to benefit from bonuses to speed.",
    ]);
    expect(table.rows[1]?.[1]).toBe("Two claws extend from the front side of the apparatus.");
  });

  test("joins a parenthetical second line onto the row above", () => {
    const table = assembleTable("", [
      line(67, "header", [
        [67, "Potion"],
        [157, "HP Regained"],
        [226, "Rarity"],
      ]),
      line(67, "row", [
        [67, "Potion of Healing"],
        [170, "4d4 + 4"],
        [225, "Uncommon"],
      ]),
      line(67, "(greater)"),
    ]);
    expect(table.rows).toEqual([["Potion of Healing (greater)", "4d4 + 4", "Uncommon"]]);
  });

  test("stacks a header word and a wrapped spell list", () => {
    const table = assembleTable("Life Domain Spells", [
      line(317, "header", [
        [317, "Cleric"],
        [373, "Prepared Spells"],
      ]),
      line(317, "Level"),
      line(339, "row", [
        [339, "3"],
        [372, "Aid, Bless, Cure Wounds,"],
      ]),
      line(372, "Lesser Restoration"),
    ]);
    expect(table.columns).toEqual(["Cleric Level", "Prepared Spells"]);
    expect(table.rows).toEqual([["3", "Aid, Bless, Cure Wounds, Lesser Restoration"]]);
  });

  test("continues a table from the right page column", () => {
    const table = assembleTable("", [
      line(68, "header", [
        [68, "1d100"],
        [102, "Effect"],
      ]),
      line(68, "row", [
        [68, "01–20"],
        [102, "You cast a spell."],
      ]),
      line(319, "row", [
        [319, "65–68"],
        [352, "An object disappears"],
      ]),
      line(352, "into the Ethereal Plane."),
      line(319, "header", [
        [319, "1d100"],
        [352, "Effect"],
      ]),
    ]);
    expect(table.columns).toEqual(["1d100", "Effect"]);
    expect(table.rows).toEqual([
      ["01–20", "You cast a spell."],
      ["65–68", "An object disappears into the Ethereal Plane."],
    ]);
  });

  test("pairs the right page side of a wide table with the same baseline", () => {
    const table = assembleTable("Levers", [
      line(
        67,
        "header",
        [
          [67, "Lever"],
          [98, "Up"],
          [321, "Down"],
        ],
        { y: 325 },
      ),
      line(
        76,
        "1 up down",
        [
          [76, "1"],
          [98, "Legs extend."],
          [321, "Legs retract, reducing the"],
        ],
        { y: 310 },
      ),
      line(
        76,
        "2 up",
        [
          [76, "2"],
          [98, "Forward window shutter opens."],
        ],
        { y: 269 },
      ),
      line(321, "Speed to 0.", undefined, { y: 297 }),
      line(321, "Forward window shutter closes.", undefined, { y: 269 }),
    ]);
    expect(table.rows).toEqual([
      ["1", "Legs extend.", "Legs retract, reducing the Speed to 0."],
      ["2", "Forward window shutter opens.", "Forward window shutter closes."],
    ]);
  });

  test("keeps a charge phrase under the charge heading", () => {
    const table = assembleTable("", [
      line(317, "header", [
        [317, "Spell"],
        [429, "Charge Cost"],
      ]),
      line(317, "row", [
        [317, "Cure Wounds"],
        [410, "1 charge per spell level"],
      ]),
      line(406, "(maximum 4 for a level 4"),
      line(445, "spell)"),
      line(317, "row2", [
        [317, "Lesser Restoration"],
        [452, "2"],
      ]),
    ]);
    expect(table.columns).toEqual(["Spell", "Charge Cost"]);
    expect(table.rows).toEqual([
      ["Cure Wounds", "1 charge per spell level (maximum 4 for a level 4 spell)"],
      ["Lesser Restoration", "2"],
    ]);
  });

  test("drops a header that repeats in the next column", () => {
    const table = assembleTable("Mysterious Deck", [
      line(70, "h1", [
        [70, "1d100"],
        [140, "1d100"],
      ]),
      line(64, "h2", [
        [64, "(13-Card"],
        [134, "(22-Card"],
        [210, "Card"],
      ]),
      line(70, "h3", [
        [70, "Deck)"],
        [140, "Deck)"],
      ]),
      line(80, "row", [
        [80, "49–56"],
        [140, "61–64"],
        [210, "Rogue"],
      ]),
      line(330, "repeat1", [
        [330, "1d100"],
        [400, "1d100"],
      ]),
      line(324, "repeat2", [
        [324, "(13-Card"],
        [394, "(22-Card"],
        [470, "Card"],
      ]),
      line(330, "repeat3", [
        [330, "Deck)"],
        [400, "Deck)"],
      ]),
      line(330, "row2", [
        [330, "65–72"],
        [400, "74–77"],
        [470, "Skull"],
      ]),
    ]);
    expect(table.columns).toEqual(["1d100 (13-Card Deck)", "1d100 (22-Card Deck)", "Card"]);
    expect(table.rows).toEqual([
      ["49–56", "61–64", "Rogue"],
      ["65–72", "74–77", "Skull"],
    ]);
  });

  test("keeps a wrapped footnote off the last row", () => {
    const table = assembleTable("Deck", [
      line(70, "header", [
        [70, "1d100"],
        [106, "Illusion*"],
      ]),
      line(70, "row", [
        [70, "97–00"],
        [106, "The card drawer"],
      ]),
      line(63, "*Stat blocks for these creatures appear in"),
      line(63, "“Monsters.”"),
    ]);
    expect(table.columns).toEqual(["1d100", "Illusion"]);
    expect(table.rows.at(-1)).toEqual(["97–00", "The card drawer"]);
    expect(table.raw).toBe("*Stat blocks for these creatures appear in “Monsters.”");
  });
});
