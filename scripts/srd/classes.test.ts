import { describe, expect, test } from "vite-plus/test";

import { optionFrom } from "./classes";
import type { FlowLine } from "./lines";

function line(text: string, font: string, extra?: Partial<FlowLine>): FlowLine {
  return {
    page: 72,
    text,
    size: 10,
    role: "body",
    indent: false,
    boldLead: null,
    font,
    cells: null,
    x: 313.5,
    y: 500,
    ...extra,
  };
}

describe("class option labels", () => {
  test("keeps a wrapped prerequisite off the rules text", () => {
    const option = optionFrom(
      "Agonizing Blast",
      [
        line("Prerequisite: Level 2+ Warlock, a Warlock Cantrip", "italic"),
        line("That Deals Damage", "italic"),
        line("Choose one of your known Warlock cantrips that", "roman"),
        line("deals damage. You can add your Charisma modifier", "roman"),
        line("to that spell’s damage rolls.", "roman"),
        line("Repeatable. You can gain this invocation more", "roman", {
          indent: true,
          boldLead: "Repeatable",
        }),
        line("than once. Each time you do so, choose a different", "roman"),
        line("eligible cantrip.", "roman"),
      ],
      new Set(),
    );
    expect(option.prerequisite).toBe("Level 2+ Warlock, a Warlock Cantrip That Deals Damage");
    expect(option.cost).toBe("");
    expect(option.description).toBe(
      "Choose one of your known Warlock cantrips that deals damage. You can add your Charisma modifier to that spell’s damage rolls.",
    );
    expect(option.repeatable).toBe(true);
    expect(option.entries).toEqual([]);
  });

  test("keeps a cost off the rules text", () => {
    const option = optionFrom(
      "Careful Spell",
      [
        line("Cost: 1 Sorcery Point", "italic"),
        line("When you cast a spell that forces other creatures", "roman"),
        line("to make a saving throw, you can protect some of", "roman"),
        line("those creatures from the spell’s full force.", "roman"),
      ],
      new Set(),
    );
    expect(option.cost).toBe("1 Sorcery Point");
    expect(option.prerequisite).toBe("");
    expect(option.description).toBe(
      "When you cast a spell that forces other creatures to make a saving throw, you can protect some of those creatures from the spell’s full force.",
    );
    expect(option.repeatable).toBe(false);
  });
});
