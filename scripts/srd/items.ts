import { assembleTable } from "../../src/lib/cards/assembleTable.ts";
import { priceBandFor } from "../../src/lib/weapons/price.ts";
import type { FlowLine } from "./lines.ts";
import {
  entryBlocks,
  joinParts,
  paragraphs,
  parenDepth,
  uniqueId,
  type TableData,
} from "./text.ts";

export type ItemVariant = { name: string; rarity: string };

export type MagicItemRecord = {
  id: string;
  name: string;
  category: string;
  rarity: string;
  attunement: string | null;
  priceBand: "minor" | "major" | "wondrous";
  typeLine: string;
  description: string;
  entries: { name: string; text: string }[];
  variants: ItemVariant[];
  tables: TableData[];
};

const RARITY_RE = /Very Rare|Uncommon|Rare|Common|Legendary|Artifact|Varies/g;
const NOT_ITEM = new Set(["Traits", "Actions", "Bonus Actions", "Reactions", "Legendary Actions"]);
const CATEGORY_RE = /Wondrous Item|Ammunition|Armor|Weapon|Potion|Ring|Rod|Scroll|Staff|Wand/;
const PROSE_RE =
  /^(This |You |While |When |Once |Any |These |After |Before |Wearing |Holding |Attacks |Your |If |A |An |The |On |In |With |As )/u;

function isTypeText(text: string): boolean {
  return (
    CATEGORY_RE.test(text) ||
    /Very Rare|Uncommon|Legendary|Artifact|\bRare\b|\bCommon\b|\bVaries\b/.test(text)
  );
}

function typeContinues(text: string): boolean {
  return /[,:(]$/.test(text) || /\bVery$/.test(text) || parenDepth(text) > 0;
}

function tableFrom(name: string, lines: FlowLine[]): TableData {
  return assembleTable(name, lines);
}

const ABILITY_RE = /^(?:Str|Dex|Con|Int|Wis|Cha)\b/;
const STAT_START_RE =
  /^(?:AC|HP|Speed|Skills|Senses|Languages|CR|Immunities|Resistances|Vulnerabilities|Gear)\b/;
const SIZE_RE = /^(?:Tiny|Small|Medium|Large|Huge|Gargantuan)\b/;

function isAbilityLine(text: string): boolean {
  return ABILITY_RE.test(text.trim());
}

function formatAbilities(text: string): string {
  const found = [...text.matchAll(/(Str|Dex|Con|Int|Wis|Cha)\s+(\d+)\s+([+−-]\d+)\s+([+−-]\d+)/g)];
  if (found.length === 0) return text.trim();
  return found.map((match) => `${match[1]} ${match[2]} (${match[3]}, save ${match[4]})`).join(", ");
}

function sentence(text: string): string {
  const trimmed = text.trim();
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function asBody(source: FlowLine, text: string, lead: string | null, indent: boolean): FlowLine {
  return { ...source, role: "body", text, boldLead: lead, indent, cells: null };
}

/** A creature stat block beside an item. The ability grid is not a data table. */
function takeStatBlock(
  lines: FlowLine[],
  index: number,
): { lines: FlowLine[]; next: number } | null {
  const heading = lines[index];
  if (!heading || heading.role !== "heading") return null;
  const ahead = lines.slice(index + 1, index + 8);
  if (!ahead.some((line) => /^AC \d/.test(line.text.trim()))) return null;

  const name = heading.text.trim();
  let cursor = index + 1;
  const statLines: FlowLine[] = [];
  while (cursor < lines.length) {
    const next = lines[cursor];
    if (!next) break;
    if (next.role === "name" || next.role === "heading") break;
    if (next.role === "body" && next.boldLead && !isAbilityLine(next.text)) break;
    statLines.push(next);
    cursor += 1;
  }

  const bits: string[] = [];
  let open = "";
  const flushBit = () => {
    if (open.trim()) bits.push(sentence(open));
    open = "";
  };
  for (const line of statLines) {
    const text = line.text.trim();
    if (/^(?:MOD(?:\s+SAVE)?)(?:\s+MOD(?:\s+SAVE)?)*$/i.test(text)) continue;
    if (isAbilityLine(text)) {
      flushBit();
      bits.push(sentence(formatAbilities(text)));
      continue;
    }
    const starts = STAT_START_RE.test(text) || SIZE_RE.test(text);
    if (starts || !open) {
      flushBit();
      open = text;
    } else open = joinParts([open, text]);
  }
  flushBit();

  const [first, ...rest] = bits;
  const built: FlowLine[] = [];
  if (first) built.push(asBody(heading, `${name}. ${first}`, name, false));
  for (const bit of rest) built.push(asBody(heading, bit, null, true));

  while (
    cursor < lines.length &&
    lines[cursor]?.role === "name" &&
    NOT_ITEM.has(lines[cursor]?.text.trim() ?? "")
  ) {
    cursor += 1;
    while (cursor < lines.length) {
      const next = lines[cursor];
      if (!next || next.role === "name" || next.role === "heading") break;
      built.push(asBody(next, next.text, next.boldLead, next.indent));
      cursor += 1;
    }
  }
  return { lines: built, next: cursor };
}

export function parseMagicItems(lines: FlowLine[]): {
  items: MagicItemRecord[];
  problems: string[];
} {
  const problems: string[] = [];
  const items: MagicItemRecord[] = [];
  const used = new Set<string>();
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line || line.role !== "name" || NOT_ITEM.has(line.text.trim())) {
      index += 1;
      continue;
    }
    const nameParts = [line.text.trim()];
    index += 1;
    while (
      index < lines.length &&
      lines[index]?.role === "name" &&
      /^and\b/i.test(lines[index]?.text ?? "")
    ) {
      nameParts.push(lines[index]!.text.trim());
      index += 1;
    }
    const name = joinParts(nameParts);
    const typeParts: string[] = [];
    while (index < lines.length && lines[index]?.role === "body" && !lines[index]?.boldLead) {
      const next = lines[index]!;
      const joined = joinParts([...typeParts, next.text]);
      if (typeParts.length === 0 && !isTypeText(next.text)) break;
      if (typeParts.length > 0 && !typeContinues(joinParts(typeParts)) && PROSE_RE.test(next.text))
        break;
      typeParts.push(next.text);
      index += 1;
      if (!typeContinues(joined)) break;
    }
    const typeLine = joinParts(typeParts);
    const body: FlowLine[] = [];
    const looseTables: { name: string; lines: FlowLine[] }[] = [];
    let pendingTitle = "";
    let pending: FlowLine[] = [];
    const flushPending = () => {
      if (pendingTitle || pending.length > 0)
        looseTables.push({ name: pendingTitle, lines: pending });
      pendingTitle = "";
      pending = [];
    };
    while (index < lines.length && lines[index]?.role !== "name") {
      const next = lines[index]!;
      const stat = takeStatBlock(lines, index);
      if (stat) {
        flushPending();
        body.push(...stat.lines);
        index = stat.next;
        continue;
      }
      if (next.role === "subhead") {
        flushPending();
        pendingTitle = next.text.trim();
        index += 1;
        continue;
      }
      if (next.role === "small" && (pendingTitle || next.cells)) {
        pending.push(next);
        index += 1;
        continue;
      }
      if (pending.length > 0 && next.role === "small") {
        pending.push(next);
        index += 1;
        continue;
      }
      flushPending();
      if (next.role === "body" || next.role === "small") body.push(next);
      index += 1;
    }
    flushPending();
    const built = entryBlocks(
      paragraphs(body.filter((entry) => entry.role === "body" || !entry.cells)),
    );
    const rarities = [...typeLine.matchAll(RARITY_RE)].map((match) => match[0]);
    const uniqueRarities: string[] = [];
    for (const rarity of rarities) {
      if (!uniqueRarities.includes(rarity)) uniqueRarities.push(rarity);
    }
    const variants: ItemVariant[] = [];
    for (const match of typeLine.matchAll(
      /(Very Rare|Uncommon|Rare|Common|Legendary|Artifact)\s*\(\s*(\+\d+)\s*\)/g,
    )) {
      variants.push({ name: match[2]!, rarity: match[1]! });
    }
    const attune = /Requires Attunement(?:\s+by\s+[^)]+)?/.exec(typeLine);
    const category = CATEGORY_RE.exec(typeLine)?.[0] ?? "";
    if (!category || uniqueRarities.length === 0) problems.push(`item type missing: ${name}`);
    const record: MagicItemRecord = {
      id: uniqueId(name, used),
      name,
      category,
      rarity: uniqueRarities.join(", "),
      attunement: attune?.[0] ?? null,
      priceBand: priceBandFor({ category, typeLine }),
      typeLine,
      description: built.description,
      entries: built.entries,
      variants,
      tables: [],
    };
    for (const table of looseTables) {
      const data = tableFrom(table.name, table.lines);
      const owner = table.name
        ? [...items, record]
            .filter((item) => table.name.startsWith(item.name))
            .sort((a, b) => b.name.length - a.name.length)[0]
        : record;
      const target = owner ?? record;
      target.tables.push(data);
      if (data.raw) problems.push(`item table raw: ${target.name} / ${data.name || "untitled"}`);
    }
    items.push(record);
  }
  return { items, problems };
}
