export const SPELL_EDITIONS = ["2014", "2024", "unknown"] as const;
export type SpellEdition = (typeof SPELL_EDITIONS)[number];

export const SPELL_SCHOOLS = [
  "Abjuration",
  "Conjuration",
  "Divination",
  "Enchantment",
  "Evocation",
  "Illusion",
  "Necromancy",
  "Transmutation",
] as const;

export type SpellSchool = (typeof SPELL_SCHOOLS)[number];

export const SPELL_CLASSES = [
  "Artificer",
  "Bard",
  "Cleric",
  "Druid",
  "Paladin",
  "Ranger",
  "Sorcerer",
  "Warlock",
  "Wizard",
] as const;

export type SpellClassName = (typeof SPELL_CLASSES)[number];

export type Spell = {
  name: string;
  source: string;
  edition: SpellEdition;
  level: number;
  school: string;
  ritual: boolean;
  concentration: boolean;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  description: string;
  atHigherLevels: string;
  classes: string[];
  subclasses: string[];
};

export function spellKey(spell: Pick<Spell, "edition" | "name">): string {
  return `${spell.edition}\u001f${spell.name}`;
}

export function parseSpellKey(key: string): { edition: SpellEdition; name: string } {
  const splitAt = key.indexOf("\u001f");
  if (splitAt === -1) {
    return { edition: "unknown", name: key };
  }
  const edition = key.slice(0, splitAt);
  const name = key.slice(splitAt + 1);
  if (edition === "2014" || edition === "2024" || edition === "unknown") {
    return { edition, name };
  }
  return { edition: "unknown", name };
}
