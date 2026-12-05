import { assembleTable } from "../../src/lib/cards/assembleTable.ts";
import type { FlowLine, LineCell } from "./lines.ts";
import {
  entryBlocks,
  joinParts,
  paragraphs,
  uniqueId,
  type Entry,
  type TableData,
} from "./text.ts";

const CLASS_NAMES = [
  "Barbarian",
  "Bard",
  "Cleric",
  "Druid",
  "Fighter",
  "Monk",
  "Paladin",
  "Ranger",
  "Rogue",
  "Sorcerer",
  "Warlock",
  "Wizard",
] as const;

const CLASS_SET = new Set<string>(CLASS_NAMES);
const SCHOOLS = new Set([
  "Abjuration",
  "Conjuration",
  "Divination",
  "Enchantment",
  "Evocation",
  "Illusion",
  "Necromancy",
  "Transmutation",
]);
const LABELS = [
  "Starting Equipment",
  "Saving Throw Proficiencies",
  "Saving Throw",
  "Skill Proficiencies",
  "Weapon Proficiencies",
  "Tool Proficiencies",
  "Armor Training",
  "Primary Ability",
  "Hit Point Die",
];

export type ClassFeature = {
  level: number;
  name: string;
  description: string;
  entries: Entry[];
  tables: TableData[];
};

export type ClassOption = {
  id: string;
  name: string;
  prerequisite: string;
  cost: string;
  repeatable: boolean;
  description: string;
  entries: Entry[];
};

export type SubclassRecord = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  features: ClassFeature[];
};

export type ProgressionRow = {
  level: number;
  proficiencyBonus: string;
  features: string[];
  columns: Record<string, string>;
};

export type ClassRecord = {
  id: string;
  name: string;
  primaryAbility: string;
  hitPointDie: string;
  savingThrows: string[];
  skills: string;
  weapons: string;
  tools: string;
  armor: string;
  startingEquipment: string;
  multiclass: string;
  progression: ProgressionRow[];
  features: ClassFeature[];
  subclasses: SubclassRecord[];
  spellList: { level: number; spells: string[] }[];
  options: ClassOption[];
};

type OpenFeature = {
  level: number;
  name: string;
  lines: FlowLine[];
  tables: TableData[];
  sidebars: Entry[];
};

function matchLabel(text: string): { label: string; value: string } | null {
  for (const label of LABELS) {
    if (text === label || text.startsWith(`${label} `)) {
      return { label, value: text.slice(label.length).trim() };
    }
  }
  return null;
}

function parseTraits(lines: FlowLine[]): Record<string, string> {
  const values: Record<string, string> = {};
  let current = "";
  for (const line of lines) {
    if (line.text === "Proficiencies" && current === "Saving Throw") {
      values["Saving Throw Proficiencies"] = values["Saving Throw"] ?? "";
      delete values["Saving Throw"];
      current = "Saving Throw Proficiencies";
      continue;
    }
    const fromCells = line.cells ? matchLabel(line.cells[0]?.text ?? "") : null;
    const found = matchLabel(line.text) ?? fromCells;
    if (found) {
      current = found.label;
      const value =
        line.cells && line.cells.length >= 2
          ? line.cells
              .slice(1)
              .map((cell) => cell.text)
              .join(" ")
          : found.value;
      values[current] = value;
      continue;
    }
    if (current) values[current] = joinParts([values[current] ?? "", line.text]);
  }
  return values;
}

function featureFrom(open: OpenFeature): ClassFeature {
  const built = entryBlocks(paragraphs(open.lines));
  return {
    level: open.level,
    name: open.name,
    description: built.description,
    entries: [...built.entries, ...open.sidebars],
    tables: open.tables,
  };
}

function tableData(name: string, lines: FlowLine[]): TableData {
  return assembleTable(name, lines);
}

function continuationRow(cells: LineCell[]): ProgressionRow | null {
  const ordered = [...cells].sort((a, b) => a.x - b.x);
  const levelText = ordered[0]?.text ?? "";
  if (!/^(?:[1-9]|1\d|20)$/.test(levelText)) return null;
  const bonus = ordered.find((cell) => /^\+\d+$/.test(cell.text));
  if (!bonus) return null;
  const feature = ordered.find(
    (cell) => /[A-Za-z—–]/.test(cell.text) && !/^D\d+$/i.test(cell.text),
  );
  const features =
    feature && /[A-Za-z]{3,}/.test(feature.text)
      ? feature.text
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean)
      : [];
  const columns: Record<string, string> = {};
  const die = ordered.find((cell) => /^D\d+$/i.test(cell.text));
  if (die) columns.Die = die.text.toUpperCase();
  return { level: Number(levelText), proficiencyBonus: bonus.text, features, columns };
}

function nearestColumn(columns: { x: number; name: string }[], x: number): string {
  let best = columns[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const column of columns) {
    const dist = Math.abs(column.x - x);
    if (dist < bestDist) {
      best = column;
      bestDist = dist;
    }
  }
  return best?.name ?? "column";
}

function parseProgression(lines: FlowLine[]): ProgressionRow[] {
  const headerCells: LineCell[] = [];
  const data: LineCell[][] = [];
  for (const line of lines) {
    if (!line.cells || line.cells.length < 2) continue;
    const hasLevel = line.cells.some((cell) => /^(?:[1-9]|1\d|20)$/.test(cell.text));
    const hasBonus = line.cells.some((cell) => /^\+\d+$/.test(cell.text));
    if (hasLevel && hasBonus) data.push(line.cells);
    else headerCells.push(...line.cells);
  }
  const columns: { x: number; name: string }[] = [];
  for (const cell of headerCells) {
    const column = columns.find((item) => Math.abs(item.x - cell.x) < 24);
    if (column) column.name = `${column.name} ${cell.text}`.replace(/\s+/g, " ").trim();
    else columns.push({ x: cell.x, name: cell.text });
  }
  return data.map((cells) => {
    const levelCell = [...cells]
      .sort((a, b) => a.x - b.x)
      .find((cell) => /^(?:[1-9]|1\d|20)$/.test(cell.text));
    const bonusCell = [...cells]
      .sort((a, b) => a.x - b.x)
      .find((cell) => /^\+\d+$/.test(cell.text));
    const featureCell = [...cells]
      .filter((cell) => /[A-Za-z]{3,}/.test(cell.text))
      .sort((a, b) => b.text.length - a.text.length)[0];
    const level = Number(levelCell?.text ?? "0");
    const extra: Record<string, string> = {};
    for (const cell of cells) {
      if (cell === levelCell || cell === bonusCell || cell === featureCell) continue;
      const name = nearestColumn(columns, cell.x);
      if (/Class Features/i.test(name) || name === "Level" || /Proficiency/i.test(name)) continue;
      extra[name] = cell.text;
    }
    return {
      level,
      proficiencyBonus: bonusCell?.text ?? "",
      features: featureCell
        ? featureCell.text
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean)
        : [],
      columns: extra,
    };
  });
}

const OPTION_LABELS = ["Prerequisite", "Cost"] as const;

function startsOptionLabel(text: string): boolean {
  return OPTION_LABELS.some((label) => text.startsWith(`${label}:`));
}

function takeOptionLabel(
  lines: FlowLine[],
  label: (typeof OPTION_LABELS)[number],
): { value: string; rest: FlowLine[] } {
  const start = lines.findIndex((line) => line.text.startsWith(`${label}:`));
  if (start < 0) return { value: "", rest: lines };
  const font = lines[start]!.font;
  let end = start + 1;
  if (font) {
    while (end < lines.length) {
      const line = lines[end]!;
      if (line.font !== font || line.boldLead || startsOptionLabel(line.text)) break;
      end += 1;
    }
  }
  const text = joinParts(lines.slice(start, end).map((line) => line.text));
  const value = text.replace(new RegExp(`^${label}:\\s*`), "").trim();
  return { value, rest: [...lines.slice(0, start), ...lines.slice(end)] };
}

export function optionFrom(name: string, lines: FlowLine[], used: Set<string>): ClassOption {
  const prerequisiteLines = takeOptionLabel(lines, "Prerequisite");
  const costLines = takeOptionLabel(prerequisiteLines.rest, "Cost");
  const built = entryBlocks(paragraphs(costLines.rest));
  let prerequisite = prerequisiteLines.value;
  let cost = costLines.value;
  const intro: string[] = [];
  if (built.description) {
    for (const part of built.description.split("\n\n")) {
      if (part.startsWith("Prerequisite:"))
        prerequisite = joinParts([prerequisite, part.slice("Prerequisite:".length).trim()]);
      else if (part.startsWith("Cost:"))
        cost = joinParts([cost, part.slice("Cost:".length).trim()]);
      else intro.push(part);
    }
  }
  const repeat = built.entries.find((entry) => entry.name === "Repeatable");
  return {
    id: uniqueId(name, used),
    name,
    prerequisite,
    cost,
    repeatable: Boolean(repeat),
    description: intro.join("\n\n"),
    entries: built.entries.filter((entry) => entry.name !== "Repeatable"),
  };
}

function sidebarText(lines: FlowLine[]): string {
  const paras: string[] = [];
  let current = "";
  for (const line of lines) {
    const piece = line.text.trim();
    if (!piece) continue;
    if (current && /[.!?]["”]?$/.test(current) && /^[A-Z“"]/.test(piece)) {
      paras.push(current);
      current = piece;
    } else current = joinParts([current, piece]);
  }
  if (current) paras.push(current);
  return paras.join("\n\n");
}

function subclassIntro(lines: FlowLine[]): { tagline: string; description: string } {
  const first = lines[0];
  if (first && !first.boldLead && first.text.length < 70 && !/[.!?]$/.test(first.text)) {
    return {
      tagline: first.text.trim(),
      description: paragraphs(lines.slice(1))
        .map((para) => para.text)
        .join("\n\n"),
    };
  }
  return {
    tagline: "",
    description: paragraphs(lines)
      .map((para) => para.text)
      .join("\n\n"),
  };
}

function spellLevel(text: string): number | null {
  if (/Cantrip|Level 0/i.test(text)) return 0;
  const match = /^Level (\d+)\b/.exec(text);
  return match ? Number(match[1]) : null;
}

function addSpell(list: { level: number; spells: string[] }[], level: number, name: string) {
  if (!name || name === "Spell" || name === "—") return;
  let bucket = list.find((item) => item.level === level);
  if (!bucket) {
    bucket = { level, spells: [] };
    list.push(bucket);
  }
  if (!bucket.spells.includes(name)) bucket.spells.push(name);
}

export function parseClasses(lines: FlowLine[]): { classes: ClassRecord[]; problems: string[] } {
  const problems: string[] = [];
  const classes: ClassRecord[] = [];
  const optionIds = new Set<string>();
  let index = 0;

  while (index < lines.length) {
    const line = lines[index]!;
    if (line.role === "chapter") {
      if (classes.length > 0) break;
      index += 1;
      continue;
    }
    if (line.role !== "title" || !CLASS_SET.has(line.text.trim())) {
      index += 1;
      continue;
    }

    const className = line.text.trim();
    index += 1;
    const traits: FlowLine[] = [];
    let multiclass: FlowLine[] = [];
    let progression: ProgressionRow[] = [];
    const features: ClassFeature[] = [];
    let open: OpenFeature | null = null;
    let subclassName = "";
    let subclassIntroLines: FlowLine[] = [];
    const subclassFeatures: ClassFeature[] = [];
    let inSubclass = false;
    const spellList: ClassRecord["spellList"] = [];
    let listLevel = 0;
    const options: ClassOption[] = [];
    let mode: "body" | "traits" | "level1" | "multiclass" | "spells" | "options" = "body";
    let openOption: { name: string; lines: FlowLine[] } | null = null;

    const saveFeature = () => {
      if (!open) return;
      const feature = featureFrom(open);
      if (inSubclass) subclassFeatures.push(feature);
      else features.push(feature);
      open = null;
    };
    const saveOption = () => {
      if (!openOption) return;
      options.push(optionFrom(openOption.name, openOption.lines, optionIds));
      openOption = null;
    };

    const atBoundary = (cursor: number) => {
      const next = lines[cursor];
      if (!next) return true;
      if (next.role === "chapter") return true;
      if (next.role === "title" && CLASS_SET.has(next.text.trim())) return true;
      return false;
    };

    while (index < lines.length && !atBoundary(index)) {
      const current = lines[index]!;
      if (
        current.role === "subhead" &&
        current.text.startsWith("Core ") &&
        current.text.endsWith(" Traits")
      ) {
        saveFeature();
        mode = "traits";
        index += 1;
        continue;
      }
      if (current.role === "heading" && /^Becoming a /.test(current.text)) {
        mode = "body";
        index += 1;
        continue;
      }
      if (current.role === "name" && current.text === "As a Level 1 Character") {
        mode = "level1";
        index += 1;
        continue;
      }
      if (current.role === "name" && current.text === "As a Multiclass Character") {
        mode = "multiclass";
        index += 1;
        continue;
      }
      if (current.role === "subhead" && current.text === `${className} Features`) {
        const tableLines: FlowLine[] = [];
        index += 1;
        while (index < lines.length && lines[index]?.role === "small") {
          tableLines.push(lines[index]!);
          index += 1;
        }
        progression = parseProgression(tableLines);
        mode = "body";
        continue;
      }
      if (current.role === "heading" && /Spell List$/.test(current.text)) {
        saveFeature();
        saveOption();
        mode = "spells";
        index += 1;
        continue;
      }
      if (current.role === "heading" && /Options$/.test(current.text)) {
        saveFeature();
        saveOption();
        mode = "options";
        index += 1;
        continue;
      }
      if (current.role === "heading" && /Subclass:/.test(current.text)) {
        saveFeature();
        saveOption();
        inSubclass = true;
        mode = "body";
        const inline = /Subclass:\s*(.+)$/.exec(current.text)?.[1]?.trim() ?? "";
        const parts = inline ? [inline] : [];
        index += 1;
        while (lines[index]?.role === "heading") {
          parts.push(lines[index]!.text.trim());
          index += 1;
        }
        subclassName = parts.join(" ");
        continue;
      }
      if (current.role === "name") {
        const featureMatch = /^Level (\d+):\s+(.+)$/.exec(current.text);
        if (mode === "options" && !featureMatch) {
          saveOption();
          openOption = { name: current.text.trim(), lines: [] };
          index += 1;
          continue;
        }
        if (featureMatch) {
          saveFeature();
          saveOption();
          mode = "body";
          open = {
            level: Number(featureMatch[1]),
            name: featureMatch[2]!.trim(),
            lines: [],
            tables: [],
            sidebars: [],
          };
          index += 1;
          continue;
        }
      }
      if (current.role === "subhead" && mode !== "spells" && mode !== "traits") {
        const title = current.text.trim();
        const tableLines: FlowLine[] = [];
        index += 1;
        while (index < lines.length && lines[index]?.role === "small") {
          tableLines.push(lines[index]!);
          index += 1;
        }
        const hasCells = tableLines.some((line) => line.cells && line.cells.length >= 2);
        if (!hasCells) {
          const text = sidebarText(tableLines);
          if (open && text) open.sidebars.push({ name: title, text });
          else if (text) problems.push(`class sidebar outside a feature: ${className} / ${title}`);
          continue;
        }
        const table = tableData(title, tableLines);
        if (open) open.tables.push(table);
        else if (table.raw) problems.push(`class table outside a feature: ${className} / ${title}`);
        continue;
      }
      if (mode === "traits" && (current.role === "small" || current.role === "body")) {
        traits.push(current);
        index += 1;
        continue;
      }
      if (mode === "level1") {
        if (current.role === "body" || current.role === "small") {
          index += 1;
          continue;
        }
        mode = "body";
        continue;
      }
      if (mode === "multiclass") {
        if (current.role === "body" || current.role === "small") {
          multiclass.push(current);
          index += 1;
          continue;
        }
        mode = "body";
        continue;
      }
      if (mode === "spells") {
        const level = current.role === "subhead" ? spellLevel(current.text) : null;
        if (level !== null) listLevel = level;
        else if (current.cells && current.cells.length >= 2) {
          const cells = current.cells;
          if (
            cells.length >= 6 &&
            SCHOOLS.has(cells[1]?.text ?? "") &&
            SCHOOLS.has(cells[4]?.text ?? "")
          ) {
            addSpell(spellList, listLevel, cells[0]!.text);
            addSpell(spellList, listLevel, cells[3]!.text);
          } else if (SCHOOLS.has(cells[1]?.text ?? ""))
            addSpell(spellList, listLevel, cells[0]!.text);
        } else if (current.role === "heading" || current.role === "name") {
          mode = "body";
          continue;
        }
        index += 1;
        continue;
      }
      if (mode === "options") {
        if (openOption && (current.role === "body" || current.role === "small"))
          openOption.lines.push(current);
        index += 1;
        continue;
      }
      if (current.role === "body" || current.role === "small") {
        if (current.cells && current.cells.length >= 2) {
          const row = continuationRow(current.cells);
          if (row && !progression.some((item) => item.level === row.level)) progression.push(row);
          index += 1;
          continue;
        }
        if (open) open.lines.push(current);
        else if (inSubclass && !subclassFeatures.length) subclassIntroLines.push(current);
      }
      index += 1;
    }

    saveFeature();
    saveOption();
    const traitValues = parseTraits(traits);
    const die = /D\d+/i.exec(traitValues["Hit Point Die"] ?? "")?.[0]?.toUpperCase() ?? "";
    const saves = (traitValues["Saving Throw Proficiencies"] ?? traitValues["Saving Throw"] ?? "")
      .split(/\s+and\s+|,\s*/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (!die) problems.push(`class hit die missing: ${className}`);
    if (!subclassName) problems.push(`class subclass missing: ${className}`);
    const intro = subclassIntro(subclassIntroLines);
    classes.push({
      id: uniqueId(className, new Set(classes.map((item) => item.id))),
      name: className,
      primaryAbility: traitValues["Primary Ability"] ?? "",
      hitPointDie: die,
      savingThrows: saves,
      skills: traitValues["Skill Proficiencies"] ?? "",
      weapons: traitValues["Weapon Proficiencies"] ?? "",
      tools: traitValues["Tool Proficiencies"] ?? "",
      armor: traitValues["Armor Training"] ?? "",
      startingEquipment: traitValues["Starting Equipment"] ?? "",
      multiclass: paragraphs(multiclass)
        .map((para) => para.text)
        .join("\n\n"),
      progression: progression.sort((a, b) => a.level - b.level),
      features,
      subclasses: subclassName
        ? [
            {
              id: uniqueId(subclassName, new Set()),
              name: subclassName,
              tagline: intro.tagline,
              description: intro.description,
              features: subclassFeatures,
            },
          ]
        : [],
      spellList,
      options,
    });
  }

  return { classes, problems };
}
