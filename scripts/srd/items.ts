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

function rowsOf(lines: FlowLine[]): { rows: string[][]; raw: string[] } {
  const rows: string[][] = [];
  const raw: string[] = [];
  for (const line of lines) {
    if (
      line.cells &&
      line.cells.length >= 2 &&
      !/^(Spell|Level|Bonus)$/.test(line.cells[0]?.text ?? "")
    ) {
      rows.push(line.cells.map((cell) => cell.text));
    } else raw.push(line.text);
  }
  return { rows, raw };
}

function tableFrom(name: string, lines: FlowLine[]): TableData {
  const built = rowsOf(lines);
  const width = Math.max(0, ...built.rows.map((row) => row.length));
  const header = built.rows[0]?.every((cell) => !/^\d+$/.test(cell)) ? built.rows[0] : undefined;
  const data = header ? built.rows.slice(1) : built.rows;
  return {
    name,
    columns:
      header && header.length === width
        ? header
        : Array.from({ length: width }, (_, index) => `col${index + 1}`),
    rows: data,
    raw: built.raw.length > 0 ? joinParts(built.raw) : undefined,
  };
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
