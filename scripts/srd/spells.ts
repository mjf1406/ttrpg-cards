import { assembleTable } from "../../src/lib/cards/assembleTable.ts";
import type { FlowLine } from "./lines.ts";
import { entryBlocks, joinParts, paragraphs, splitHigher, uniqueId } from "./text.ts";

const SCHOOLS = [
  "Abjuration",
  "Conjuration",
  "Divination",
  "Enchantment",
  "Evocation",
  "Illusion",
  "Necromancy",
  "Transmutation",
] as const;

const SCHOOL_RE = SCHOOLS.join("|");
const HEADER_RE = new RegExp(
  `^(?:Level (?<level>\\d+) )?(?<school>${SCHOOL_RE})(?: Cantrip)? \\((?<classes>[^)]*)\\)\\s*$`,
);
const CANTRIP_RE = new RegExp(`^(?<school>${SCHOOL_RE}) Cantrip \\((?<classes>[^)]*)\\)\\s*$`);
const STAT_RE = /^(Casting Time|Range|Components?|Duration):\s*(.*)$/;
const NOT_SPELL = new Set(["Traits", "Actions", "Bonus Actions", "Reactions", "Legendary Actions"]);

export type SpellRecord = {
  id: string;
  name: string;
  source: string;
  edition: "2024";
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
  entries: { name: string; text: string }[];
  tables: { name: string; columns: string[]; rows: string[][] }[];
};

function parseHeader(text: string): { level: number; school: string; classes: string[] } | null {
  const cantrip = CANTRIP_RE.exec(text);
  if (cantrip?.groups?.school) {
    return {
      level: 0,
      school: cantrip.groups.school,
      classes: cantrip.groups.classes
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean),
    };
  }
  const match = HEADER_RE.exec(text);
  if (!match?.groups?.school) return null;
  return {
    level: match.groups.level ? Number(match.groups.level) : 0,
    school: match.groups.school,
    classes: (match.groups.classes ?? "")
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean),
  };
}

export function parseSpells(lines: FlowLine[]): { spells: SpellRecord[]; problems: string[] } {
  const problems: string[] = [];
  const spells: SpellRecord[] = [];
  const used = new Set<string>();
  let index = 0;
  while (index < lines.length && lines[index]?.role !== "name") index += 1;

  while (index < lines.length) {
    const nameLine = lines[index];
    if (!nameLine || nameLine.role !== "name" || NOT_SPELL.has(nameLine.text.trim())) {
      index += 1;
      continue;
    }
    const name = nameLine.text.trim();
    index += 1;
    const headerParts: string[] = [];
    while (
      index < lines.length &&
      lines[index]?.role !== "small" &&
      lines[index]?.role !== "name"
    ) {
      const line = lines[index]!;
      headerParts.push(line.text);
      index += 1;
      if (headerParts.join(" ").includes(")")) break;
    }
    const header = parseHeader(joinParts(headerParts));
    const stats: Record<string, string> = {};
    let statKey = "";
    while (index < lines.length) {
      const line = lines[index]!;
      if (line.role === "name" && !NOT_SPELL.has(line.text.trim())) break;
      const stat = STAT_RE.exec(line.text);
      if (stat && (line.role === "small" || line.role === "body") && !line.cells) {
        statKey = stat[1] === "Component" ? "Components" : stat[1]!;
        stats[statKey] = stat[2] ?? "";
        index += 1;
        continue;
      }
      if (statKey && line.role === "small" && !line.cells) {
        stats[statKey] = joinParts([stats[statKey] ?? "", line.text]);
        index += 1;
        continue;
      }
      break;
    }
    const body: FlowLine[] = [];
    const tables: SpellRecord["tables"] = [];
    const notes: string[] = [];
    let tableLines: FlowLine[] = [];
    const flushTable = () => {
      if (tableLines.length === 0) return;
      const table = assembleTable("", tableLines);
      if (table.columns.length > 0 || table.rows.length > 0) {
        tables.push({ name: table.name, columns: table.columns, rows: table.rows });
      }
      if (table.raw) notes.push(table.raw);
      tableLines = [];
    };
    while (
      index < lines.length &&
      !(lines[index]?.role === "name" && !NOT_SPELL.has(lines[index]?.text.trim() ?? ""))
    ) {
      const line = lines[index]!;
      const openTable = tableLines.length > 0;
      const tableLine =
        line.role === "small" &&
        !line.boldLead &&
        ((line.cells && line.cells.length >= 2) || openTable);
      if (tableLine) tableLines.push(line);
      else {
        flushTable();
        if (line.role === "body" || line.role === "small" || line.role === "name") body.push(line);
      }
      index += 1;
    }
    flushTable();
    if (!header) {
      problems.push(`spell header missing: ${name}`);
      continue;
    }
    const built = entryBlocks(paragraphs(body));
    const higher = splitHigher(built.entries);
    const description = [built.description, ...notes].filter((part) => part.trim()).join("\n\n");
    const castingTime = stats["Casting Time"] ?? "";
    const duration = stats.Duration ?? "";
    if (!castingTime || !stats.Range || !stats.Components || !duration) {
      problems.push(`spell stats missing: ${name}`);
    }
    spells.push({
      id: uniqueId(name, used),
      name,
      source: "SRD 5.2.1",
      edition: "2024",
      level: header.level,
      school: header.school,
      ritual: /ritual/i.test(castingTime),
      concentration: /^Concentration\b/.test(duration),
      castingTime,
      range: stats.Range ?? "",
      components: stats.Components ?? "",
      duration,
      description,
      atHigherLevels: higher.atHigherLevels,
      classes: header.classes,
      subclasses: [],
      entries: higher.entries,
      tables,
    });
  }
  return { spells, problems };
}
