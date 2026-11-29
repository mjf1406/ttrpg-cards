export const CREATURE_TYPES = [
  "Aberration",
  "Beast",
  "Celestial",
  "Construct",
  "Dragon",
  "Elemental",
  "Fey",
  "Fiend",
  "Giant",
  "Humanoid",
  "Monstrosity",
  "Ooze",
  "Plant",
  "Swarm of Tiny Beasts",
  "Swarm of Tiny Undead",
  "Undead",
] as const;

export type CreatureType = (typeof CREATURE_TYPES)[number];

export const CREATURE_TYPE_LABEL_KEYS = {
  Aberration: "type_Aberration",
  Beast: "type_Beast",
  Celestial: "type_Celestial",
  Construct: "type_Construct",
  Dragon: "type_Dragon",
  Elemental: "type_Elemental",
  Fey: "type_Fey",
  Fiend: "type_Fiend",
  Giant: "type_Giant",
  Humanoid: "type_Humanoid",
  Monstrosity: "type_Monstrosity",
  Ooze: "type_Ooze",
  Plant: "type_Plant",
  "Swarm of Tiny Beasts": "type_SwarmOfTinyBeasts",
  "Swarm of Tiny Undead": "type_SwarmOfTinyUndead",
  Undead: "type_Undead",
} as const satisfies Record<CreatureType, string>;

export const MONSTER_GROUPS = ["monster", "animal"] as const;

export type MonsterGroup = (typeof MONSTER_GROUPS)[number];

export const ABILITY_KEYS = ["str", "dex", "con", "int", "wis", "cha"] as const;

export type AbilityKey = (typeof ABILITY_KEYS)[number];

export type AbilityScore = {
  score: number;
  mod: number;
  save: number;
};

export type MonsterEntry = {
  name: string;
  text: string;
};

export type Monster = {
  id: string;
  name: string;
  group: MonsterGroup;
  size: string;
  type: string;
  alignment: string;
  ac: string;
  hp: { average: number; formula: string };
  speed: string;
  initiative: string;
  abilities: Record<AbilityKey, AbilityScore>;
  skills: string;
  resistances: string;
  vulnerabilities: string;
  immunities: string;
  gear: string;
  senses: string;
  languages: string;
  cr: string;
  traits: MonsterEntry[];
  actions: MonsterEntry[];
  bonusActions: MonsterEntry[];
  reactions: MonsterEntry[];
  legendaryActions: MonsterEntry[];
};

export function monsterKey(monster: Pick<Monster, "id">): string {
  return monster.id;
}

export function isCreatureType(value: string): value is CreatureType {
  return (CREATURE_TYPES as readonly string[]).includes(value);
}

export function isMonsterGroup(value: string): value is MonsterGroup {
  return value === "monster" || value === "animal";
}

export function formatSigned(value: number): string {
  if (value > 0) return `+${value}`;
  return String(value);
}

export function formatAbility(ability: AbilityScore): string {
  return `${ability.score} (${formatSigned(ability.mod)})`;
}

export function formatHitPoints(hp: { average: number; formula: string }): string {
  const formula = hp.formula.trim();
  if (!formula) return String(hp.average);
  return `${hp.average} (${formula})`;
}

export function monsterSubtitle(
  monster: Pick<Monster, "size" | "alignment">,
  typeText: string,
): string {
  const kind = [monster.size, typeText].filter(Boolean).join(" ");
  if (!monster.alignment) return kind;
  if (!kind) return monster.alignment;
  return `${kind}, ${monster.alignment}`;
}

export function challengeValue(cr: string): number {
  const text = cr.trim();
  if (text.includes("/")) {
    const [numerator, denominator] = text.split("/");
    const top = Number(numerator);
    const bottom = Number(denominator);
    if (bottom) return top / bottom;
  }
  const value = Number(text);
  return Number.isFinite(value) ? value : 99;
}
