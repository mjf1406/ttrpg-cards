import type { FlowLine } from "./lines.ts";
import { entryBlocks, joinParts, paragraphs, uniqueId, type Entry } from "./text.ts";

export type AbilityScore = { score: number; mod: number; save: number };

export type MonsterRecord = {
  id: string;
  name: string;
  group: "monster" | "animal";
  cluster: string;
  size: string;
  type: string;
  tags: string[];
  alignment: string;
  ac: string;
  hp: { average: number; formula: string };
  speed: string;
  initiative: { modifier: string; score: number };
  abilities: Record<"str" | "dex" | "con" | "int" | "wis" | "cha", AbilityScore>;
  skills: string;
  resistances: string;
  vulnerabilities: string;
  immunities: { damage: string[]; conditions: string[] };
  gear: string;
  senses: string;
  languages: string;
  cr: string;
  xp: number;
  proficiencyBonus: number;
  challenge: string;
  traits: Entry[];
  actions: Entry[];
  bonusActions: Entry[];
  reactions: Entry[];
  legendaryActions: Entry[];
};

const SIZES = "Tiny|Small|Medium|Large|Huge|Gargantuan";
const TYPE_RE = new RegExp(
  `^(${SIZES})(?:\\s+or\\s+(${SIZES}))?\\s+([A-Za-z]+(?:\\s+[A-Za-z]+)*)(?:\\s+\\(([^)]+)\\))?,\\s*(.+)$`,
);
const SECTIONS = new Set(["Traits", "Actions", "Bonus Actions", "Reactions", "Legendary Actions"]);
const STAT_LABELS = [
  "Skills",
  "Resistances",
  "Vulnerabilities",
  "Immunities",
  "Gear",
  "Senses",
  "Languages",
  "CR",
  "Saving Throws",
];
const CONDITIONS = new Set([
  "Blinded",
  "Charmed",
  "Deafened",
  "Exhaustion",
  "Frightened",
  "Grappled",
  "Incapacitated",
  "Invisible",
  "Paralyzed",
  "Petrified",
  "Poisoned",
  "Prone",
  "Restrained",
  "Stunned",
  "Unconscious",
]);

const EMPTY_ABILITY: AbilityScore = { score: 0, mod: 0, save: 0 };

function blankAbilities(): MonsterRecord["abilities"] {
  return {
    str: { ...EMPTY_ABILITY },
    dex: { ...EMPTY_ABILITY },
    con: { ...EMPTY_ABILITY },
    int: { ...EMPTY_ABILITY },
    wis: { ...EMPTY_ABILITY },
    cha: { ...EMPTY_ABILITY },
  };
}

function signed(text: string): number {
  return Number(text.replace("−", "-").replace("+", ""));
}

function parseAbilities(text: string, into: MonsterRecord["abilities"]): boolean {
  const re = /(Str|Dex|Con|Int|Wis|WIS|Cha)\s+(\d+)\s+([+−-]\d+)\s+([+−-]\d+)/g;
  let found = false;
  for (const match of text.matchAll(re)) {
    found = true;
    const key =
      match[1]!.toLowerCase() === "wis"
        ? "wis"
        : (match[1]!.toLowerCase() as keyof MonsterRecord["abilities"]);
    into[key] = { score: Number(match[2]), mod: signed(match[3]!), save: signed(match[4]!) };
  }
  return found;
}

function splitList(text: string): string[] {
  return text
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && part !== "and");
}

function immunitiesOf(text: string): MonsterRecord["immunities"] {
  const [damageText, conditionText] = text.split(";");
  if (conditionText !== undefined) {
    return { damage: splitList(damageText ?? ""), conditions: splitList(conditionText) };
  }
  const damage: string[] = [];
  const conditions: string[] = [];
  for (const part of splitList(text)) {
    if (CONDITIONS.has(part)) conditions.push(part);
    else damage.push(part);
  }
  return { damage, conditions };
}

function namedBlocks(lines: FlowLine[]): Entry[] {
  const built = entryBlocks(paragraphs(lines));
  const entries = [...built.entries];
  if (built.description) {
    const colon = /^([A-Z][^:]{2,60}):\s*([\s\S]+)$/.exec(built.description);
    if (colon) entries.unshift({ name: colon[1]!.trim(), text: colon[2]!.trim() });
    else entries.unshift({ name: "", text: built.description });
  }
  return entries.filter((entry) => entry.name || entry.text);
}

function sectionKey(
  name: string,
):
  | keyof Pick<
      MonsterRecord,
      "traits" | "actions" | "bonusActions" | "reactions" | "legendaryActions"
    >
  | null {
  if (name === "Traits") return "traits";
  if (name === "Actions") return "actions";
  if (name === "Bonus Actions") return "bonusActions";
  if (name === "Reactions") return "reactions";
  if (name === "Legendary Actions") return "legendaryActions";
  return null;
}

export function parseMonsters(lines: FlowLine[]): {
  monsters: MonsterRecord[];
  problems: string[];
} {
  const problems: string[] = [];
  const monsters: MonsterRecord[] = [];
  const used = new Set<string>();
  let group: MonsterRecord["group"] = "monster";
  let index = 0;

  const nextContent = (start: number): FlowLine | undefined => {
    for (let cursor = start; cursor < lines.length; cursor += 1) {
      const line = lines[cursor];
      if (!line) continue;
      if (line.role === "chapter" || line.role === "title" || line.role === "heading") return line;
      if (line.text.trim()) return line;
    }
    return undefined;
  };

  while (index < lines.length) {
    const line = lines[index]!;
    if (line.role === "chapter") {
      if (/^Animals$/.test(line.text)) group = "animal";
      else if (monsters.length > 0 && !/^Monsters A[–-]Z$/.test(line.text)) break;
      index += 1;
      continue;
    }
    let cluster = "";
    let name = "";
    if (line.role === "title") {
      const following = nextContent(index + 1);
      if (following?.role === "heading" && following.text.trim() !== line.text.trim()) {
        cluster = line.text.trim();
        name = following.text.trim();
        index += 2;
      } else if (following?.role === "heading") {
        name = line.text.trim();
        index += 2;
      } else if (following && TYPE_RE.test(following.text)) {
        name = line.text.trim();
        index += 1;
      } else {
        index += 1;
        continue;
      }
    } else if (line.role === "heading" && TYPE_RE.test(nextContent(index + 1)?.text ?? "")) {
      name = line.text.trim();
      index += 1;
    } else {
      index += 1;
      continue;
    }

    const typeParts: string[] = [];
    while (
      index < lines.length &&
      lines[index]?.role === "small" &&
      !/^AC\b/.test(lines[index]?.text ?? "")
    ) {
      typeParts.push(lines[index]!.text);
      index += 1;
    }
    const typeMatch = TYPE_RE.exec(joinParts(typeParts));
    const stats = new Map<string, string>();
    const abilities = blankAbilities();
    let sawAbility = false;
    const takeStat = (text: string) => {
      if (/^(MOD\s+SAVE\s*)+$/.test(text)) return;
      const label = STAT_LABELS.find((item) => text === item || text.startsWith(`${item} `));
      if (label) {
        stats.set(label, text.slice(label.length).trim());
        return;
      }
      const ac = /^AC\s+(.+)$/.exec(text);
      if (ac) {
        const rest = ac[1]!;
        const init = /^(.*?)\s+Initiative\s+(.+)$/.exec(rest);
        if (init) {
          stats.set("AC", init[1]!.trim());
          stats.set("Initiative", init[2]!.trim());
        } else stats.set("AC", rest.trim());
        return;
      }
      if (/^HP\s+/.test(text)) {
        stats.set("HP", text.slice(2).trim());
        return;
      }
      if (/^Speed\s+/.test(text)) {
        stats.set("Speed", text.slice(5).trim());
        return;
      }
      const previous = [...stats.keys()].at(-1);
      if (previous) stats.set(previous, joinParts([stats.get(previous) ?? "", text]));
    };

    while (
      index < lines.length &&
      lines[index]?.role !== "heading" &&
      lines[index]?.role !== "title" &&
      lines[index]?.role !== "chapter"
    ) {
      const current = lines[index]!;
      if (current.role === "name" && SECTIONS.has(current.text.trim())) break;
      if (current.role === "body" && /(Str|Dex|Con|Int|Wis|Cha)\s+\d+/.test(current.text)) {
        sawAbility = parseAbilities(current.text, abilities) || sawAbility;
        index += 1;
        continue;
      }
      if (current.role === "small" || current.role === "body") takeStat(current.text.trim());
      index += 1;
    }

    const blocks: Record<string, FlowLine[]> = {};
    let section = "";
    while (index < lines.length) {
      const current = lines[index]!;
      if (current.role === "heading" || current.role === "title" || current.role === "chapter")
        break;
      if (current.role === "name" && SECTIONS.has(current.text.trim())) {
        section = current.text.trim();
        blocks[section] = [];
        index += 1;
        continue;
      }
      if (section && (current.role === "small" || current.role === "body"))
        blocks[section]!.push(current);
      index += 1;
    }

    const hpText = stats.get("HP") ?? "";
    const hpMatch = /^(\d+)(?:\s*\(([^)]+)\))?/.exec(hpText);
    const initText = stats.get("Initiative") ?? "";
    const initMatch = /([+−-]?\d+)\s*\((\d+)\)/.exec(initText);
    const challenge = stats.get("CR") ?? "";
    const crMatch = /^([\d/]+)/.exec(challenge);
    const xpMatch = /XP\s+([\d,]+)/.exec(challenge);
    const pbMatch = /PB\s+\+(\d+)/.exec(challenge);
    if (!typeMatch) problems.push(`monster type missing: ${name}`);
    if (!sawAbility) problems.push(`monster abilities missing: ${name}`);
    if (!crMatch) problems.push(`monster challenge missing: ${name}`);

    const record: MonsterRecord = {
      id: uniqueId(name, used),
      name,
      group,
      cluster,
      size: typeMatch?.[2] ? `${typeMatch[1]} or ${typeMatch[2]}` : (typeMatch?.[1] ?? ""),
      type: typeMatch?.[3] ?? "",
      tags: typeMatch?.[4] ? splitList(typeMatch[4]) : [],
      alignment: typeMatch?.[5]?.trim() ?? "",
      ac: stats.get("AC") ?? "",
      hp: { average: hpMatch ? Number(hpMatch[1]) : 0, formula: hpMatch?.[2] ?? "" },
      speed: stats.get("Speed") ?? "",
      initiative: {
        modifier: initMatch?.[1]?.replace("−", "-") ?? "",
        score: initMatch ? Number(initMatch[2]) : 0,
      },
      abilities,
      skills: stats.get("Skills") ?? "",
      resistances: stats.get("Resistances") ?? "",
      vulnerabilities: stats.get("Vulnerabilities") ?? "",
      immunities: immunitiesOf(stats.get("Immunities") ?? ""),
      gear: stats.get("Gear") ?? "",
      senses: stats.get("Senses") ?? "",
      languages: stats.get("Languages") ?? "",
      cr: crMatch?.[1] ?? "",
      xp: xpMatch ? Number(xpMatch[1].replace(/,/g, "")) : 0,
      proficiencyBonus: pbMatch ? Number(pbMatch[1]) : 0,
      challenge,
      traits: [],
      actions: [],
      bonusActions: [],
      reactions: [],
      legendaryActions: [],
    };
    for (const [title, blockLines] of Object.entries(blocks)) {
      const key = sectionKey(title);
      if (key) record[key] = namedBlocks(blockLines);
    }
    monsters.push(record);
  }
  return { monsters, problems };
}
