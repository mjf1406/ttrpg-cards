import { structuredTextToHtml, type RichEntry } from "@/lib/cards/html";
import { ABILITY_KEYS, formatAbility, type Monster, type MonsterEntry } from "@/lib/monsters/types";

export type MonsterBodyLabels = {
  skills: string;
  resistances: string;
  vulnerabilities: string;
  immunities: string;
  gear: string;
  senses: string;
  languages: string;
  traits: string;
  actions: string;
  bonusActions: string;
  reactions: string;
  legendaryActions: string;
  abilities: readonly [string, string, string, string, string, string];
};

function pushLine(lines: string[], label: string, value: string) {
  const text = value.trim();
  if (!text) return;
  lines.push(`**${label}** ${text}`);
}

function pushSection(entries: RichEntry[], label: string, section: readonly MonsterEntry[]) {
  const filled = section.filter((entry) => entry.name.trim() || entry.text.trim());
  if (filled.length === 0) return;
  entries.push({ name: label, text: "" });
  for (const entry of filled) entries.push(entry);
}

export function monsterBodyHtml(monster: Monster, labels: MonsterBodyLabels): string {
  const table = structuredTextToHtml({
    description: "",
    tables: [
      {
        name: "",
        columns: [...labels.abilities],
        rows: [ABILITY_KEYS.map((key) => formatAbility(monster.abilities[key]))],
      },
    ],
  });
  const lines: string[] = [];
  pushLine(lines, labels.skills, monster.skills);
  pushLine(lines, labels.resistances, monster.resistances);
  pushLine(lines, labels.vulnerabilities, monster.vulnerabilities);
  pushLine(lines, labels.immunities, monster.immunities);
  pushLine(lines, labels.gear, monster.gear);
  pushLine(lines, labels.senses, monster.senses);
  pushLine(lines, labels.languages, monster.languages);
  const entries: RichEntry[] = [];
  pushSection(entries, labels.traits, monster.traits);
  pushSection(entries, labels.actions, monster.actions);
  pushSection(entries, labels.bonusActions, monster.bonusActions);
  pushSection(entries, labels.reactions, monster.reactions);
  pushSection(entries, labels.legendaryActions, monster.legendaryActions);
  const body = structuredTextToHtml({ description: lines.join("\n\n"), entries });
  return `${table}${body}`;
}
