import type { FlowLine } from "./lines.ts";

export type Entry = { name: string; text: string };

export type TableData = {
  name: string;
  columns: string[];
  rows: string[][];
  raw?: string;
};

export function slug(name: string): string {
  const base = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "entry";
}

export function uniqueId(name: string, used: Set<string>): string {
  const base = slug(name);
  let id = base;
  let n = 2;
  while (used.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  used.add(id);
  return id;
}

export function joinParts(parts: string[]): string {
  let text = "";
  for (const raw of parts) {
    const part = raw.trim();
    if (!part) continue;
    if (!text) {
      text = part;
      continue;
    }
    if (part === "-" || part === "‐") {
      text = `${text}-`;
      continue;
    }
    if (text.endsWith("-") && /^[a-z(]/.test(part)) text = text.slice(0, -1) + part;
    else text = `${text} ${part}`;
  }
  return text.replace(/[ \t]{2,}/g, " ").trim();
}

export type Paragraph = { lead: string | null; text: string };

export function paragraphs(lines: FlowLine[]): Paragraph[] {
  const out: Paragraph[] = [];
  let current: Paragraph | null = null;
  const flush = () => {
    if (current && current.text.trim()) out.push({ lead: current.lead, text: current.text.trim() });
    current = null;
  };
  for (const line of lines) {
    const bullet = /^[•●]/.test(line.text.trim());
    const ended = current !== null && /[.!?]["”]?$/.test(current.text);
    const fresh = !current || line.boldLead !== null || bullet || (line.indent && ended);
    if (fresh) flush();
    let piece = line.text.trim();
    if (line.boldLead && piece.startsWith(line.boldLead)) {
      piece = piece.slice(line.boldLead.length).replace(/^\.\s*/, "");
    }
    if (!current) current = { lead: line.boldLead, text: piece };
    else current.text = joinParts([current.text, piece]);
  }
  flush();
  return out;
}

export function entryBlocks(paras: Paragraph[]): { description: string; entries: Entry[] } {
  const intro: string[] = [];
  const entries: Entry[] = [];
  let open: Entry | null = null;
  for (const para of paras) {
    if (para.lead) {
      open = { name: para.lead, text: para.text };
      entries.push(open);
      continue;
    }
    if (open) open.text = open.text ? `${open.text}\n\n${para.text}` : para.text;
    else intro.push(para.text);
  }
  return { description: intro.join("\n\n"), entries };
}

export function parenDepth(text: string): number {
  let depth = 0;
  for (const char of text) {
    if (char === "(") depth += 1;
    else if (char === ")") depth -= 1;
  }
  return depth;
}

const HIGHER_LEADS = new Set(["Using a Higher-Level Spell Slot", "Cantrip Upgrade"]);

export function splitHigher(entries: Entry[]): { entries: Entry[]; atHigherLevels: string } {
  const rest: Entry[] = [];
  const higher: string[] = [];
  for (const entry of entries) {
    if (HIGHER_LEADS.has(entry.name)) higher.push(entry.text);
    else rest.push(entry);
  }
  return { entries: rest, atHigherLevels: higher.join("\n\n") };
}
