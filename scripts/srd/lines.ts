import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

export type LineRole = "chapter" | "title" | "heading" | "name" | "subhead" | "body" | "small";

export type LineCell = { text: string; x: number };

export type FlowLine = {
  page: number;
  text: string;
  size: number;
  role: LineRole;
  indent: boolean;
  /** Bold label at the start of the line, without the trailing period. */
  boldLead: string | null;
  /** Embedded font id when every glyph on the line uses that font. Empty when the line mixes fonts. */
  font: string;
  /** Pieces split by a wide gap. Null when the line is one phrase. */
  cells: LineCell[] | null;
  /** Left edge of the first glyph on the line. */
  x: number;
  /** Baseline of the line. Higher values are higher on the page. */
  y: number;
};

type Span = {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  font: string;
  bold: boolean;
};

const FOOTER_Y = 46;
const GUTTER = 300;
const LABEL_RE = /^[A-Z][^.]{0,80}\.$/;

type TextRun = {
  str: string;
  transform: number[];
  width: number;
  height: number;
  fontName: string;
};

function roleFor(size: number): LineRole {
  if (size >= 22) return "chapter";
  if (size >= 16.5) return "title";
  if (size >= 13.2) return "heading";
  if (size >= 11.2) return "name";
  if (size >= 10.2) return "subhead";
  if (size >= 9.7) return "body";
  return "small";
}

function boldFontIds(spans: Span[]): Set<string> {
  const byFont = new Map<string, string[]>();
  for (const span of spans) {
    const list = byFont.get(span.font) ?? [];
    list.push(span.text.trim());
    byFont.set(span.font, list);
  }
  const bold = new Set<string>();
  for (const [font, texts] of byFont) {
    const useful = texts.filter((text) => text.length > 1);
    if (useful.length === 0) continue;
    const labels = useful.filter((text) => LABEL_RE.test(text));
    if (labels.length >= 1 && labels.length / useful.length >= 0.5) bold.add(font);
  }
  return bold;
}

function joinSpanText(parts: { text: string; x: number; w: number }[]): string {
  let text = "";
  let end = 0;
  for (const part of parts) {
    if (!text) {
      text = part.text;
      end = part.x + part.w;
      continue;
    }
    const gap = part.x - end;
    const letterDigit = /[A-Za-z]$/.test(text) && /^\d/.test(part.text);
    const digitLetter = /\d$/.test(text) && /^[A-Za-z]/.test(part.text);
    if (text.endsWith("-") && /^[a-z]/.test(part.text)) text = text.slice(0, -1) + part.text;
    else if (gap < 1.3 && !(gap >= 0.35 && (letterDigit || digitLetter))) text += part.text;
    else text += ` ${part.text}`;
    end = part.x + part.w;
  }
  return text.replace(/[ \t]+/g, " ").trim();
}

type BuiltLine = {
  page: number;
  y: number;
  x: number;
  size: number;
  text: string;
  boldLead: string | null;
  font: string;
  cells: LineCell[] | null;
  column: "left" | "right" | "full";
};

function singleFont(spans: Span[]): string {
  const font = spans[0]?.font ?? "";
  if (!font) return "";
  return spans.every((span) => span.font === font) ? font : "";
}

function cellsOf(spans: Span[]): LineCell[] | null {
  if (spans.length < 2) return null;
  const groups: Span[][] = [];
  for (const span of spans) {
    const group = groups.at(-1);
    const prev = group?.at(-1);
    const gap = prev ? span.x - (prev.x + prev.w) : 0;
    if (!group || !prev || gap > 8) groups.push([span]);
    else group.push(span);
  }
  if (groups.length < 2) return null;
  return groups.map((group) => ({ text: joinSpanText(group), x: group[0]!.x }));
}

const SMALL_WORDS = new Set(["a", "an", "and", "of", "or", "the", "to", "in"]);

function titleCase(text: string): string {
  return text.replace(/\b[A-Za-z]+/g, (word, index) => {
    const lower = word.toLowerCase();
    if (index > 0 && SMALL_WORDS.has(lower)) return lower;
    return `${lower.slice(0, 1).toUpperCase()}${lower.slice(1)}`;
  });
}

function withSmallCaps(spans: Span[]): { spans: Span[]; heading: boolean } {
  const maxH = Math.max(...spans.map((span) => span.h));
  let changed = false;
  const next = spans.map((span) => {
    const letters = span.text.trim();
    if (
      span.h > 0 &&
      span.h < maxH * 0.82 &&
      /[A-Z]/.test(letters) &&
      /^[A-Za-z]+$/.test(letters)
    ) {
      changed = true;
      return { ...span, text: span.text.replace(/[A-Z]/g, (letter) => letter.toLowerCase()) };
    }
    return span;
  });
  return { spans: next, heading: changed };
}

function buildSide(spans: Span[], page: number, column: BuiltLine["column"]): BuiltLine | null {
  if (spans.length === 0) return null;
  const prepared = withSmallCaps([...spans].sort((a, b) => a.x - b.x));
  const ordered = prepared.spans;
  let text = joinSpanText(ordered);
  if (prepared.heading && text.length < 90 && !/[.!?0-9]/.test(text)) text = titleCase(text);
  if (!text) return null;
  const size = Math.max(...ordered.map((span) => span.h));
  const first = ordered[0]!;
  let boldLead: string | null = null;
  if (first.bold && LABEL_RE.test(first.text.trim())) {
    boldLead = first.text.trim().replace(/\.$/, "");
  }
  return {
    page,
    y: first.y,
    x: first.x,
    size,
    text,
    boldLead,
    font: singleFont(ordered),
    cells: cellsOf(ordered),
    column,
  };
}

function tokensOf(spans: Span[]): string[] {
  return spans.flatMap((span) => span.text.trim().split(/\s+/)).filter((token) => token.length > 0);
}

function rightIsNumeric(spans: Span[]): boolean {
  const tokens = tokensOf(spans);
  if (tokens.length === 0) return false;
  return tokens.every((token) => /^[+−-]?\d+(?:\/\d+)?$/.test(token));
}

function leftIsTableRow(spans: Span[]): boolean {
  const text = joinSpanText([...spans].sort((a, b) => a.x - b.x));
  if (/^(?:[1-9]|1\d|20)\b/.test(text)) return true;
  if (/^(Level|Proficiency|Bonus|Class|Spell|Cantrips)\b/.test(text)) return true;
  const tokens = text.split(/\s+/).filter(Boolean);
  return (
    tokens.length > 0 &&
    tokens.length <= 8 &&
    tokens.every((token) => /^[A-Z][A-Za-z]*$/.test(token))
  );
}

function rightIsHeader(spans: Span[]): boolean {
  const tokens = tokensOf(spans);
  if (tokens.length === 0) return false;
  return tokens.every((token) => /^[A-Z][A-Za-z]{0,18}$/.test(token));
}

function linesOnPage(spans: Span[], page: number): BuiltLine[] {
  const rows: { spans: Span[]; y: number; table: boolean }[] = [];
  const sorted = [...spans].sort((a, b) => b.y - a.y || a.x - b.x);
  for (const span of sorted) {
    const row = rows.find((candidate) => Math.abs(candidate.y - span.y) <= 1.6);
    if (row) row.spans.push(span);
    else rows.push({ spans: [span], y: span.y, table: false });
  }

  for (const row of rows) {
    const ordered = [...row.spans].sort((a, b) => a.x - b.x);
    const right = ordered.filter((span) => span.x >= GUTTER);
    if (right.length === 0) continue;
    const crosses = ordered.some((span) => span.x < GUTTER - 8 && span.x + span.w > GUTTER + 8);
    const size = Math.max(...ordered.map((span) => span.h));
    const left = ordered.filter((span) => span.x < GUTTER);
    row.table = crosses || (size < 9.7 && rightIsNumeric(right) && leftIsTableRow(left));
  }
  for (const row of rows) {
    if (row.table) continue;
    const ordered = [...row.spans].sort((a, b) => a.x - b.x);
    const right = ordered.filter((span) => span.x >= GUTTER);
    if (right.length === 0) continue;
    const size = Math.max(...ordered.map((span) => span.h));
    const nearTable = rows.some((other) => other.table && other.y < row.y && row.y - other.y < 28);
    if (nearTable && size < 9.7 && (rightIsNumeric(right) || rightIsHeader(right)))
      row.table = true;
  }

  const pieces: BuiltLine[] = [];
  for (const row of rows) {
    const ordered = [...row.spans].sort((a, b) => a.x - b.x);
    if (row.table) {
      const line = buildSide(ordered, page, "full");
      if (line) pieces.push(line);
      continue;
    }
    const left = ordered.filter((span) => span.x < GUTTER);
    const right = ordered.filter((span) => span.x >= GUTTER);
    const leftLine = buildSide(left, page, "left");
    const rightLine = buildSide(right, page, "right");
    if (leftLine) pieces.push(leftLine);
    if (rightLine) pieces.push(rightLine);
  }

  const fullLines = pieces.filter((line) => line.column === "full").sort((a, b) => b.y - a.y);
  const clusters: BuiltLine[][] = [];
  for (const line of fullLines) {
    const cluster = clusters.at(-1);
    const previous = cluster?.at(-1);
    if (!cluster || !previous || previous.y - line.y < 36) {
      if (cluster) cluster.push(line);
      else clusters.push([line]);
    } else clusters.push([line]);
  }
  for (const cluster of clusters) {
    const top = Math.max(...cluster.map((line) => line.y));
    const bottom = Math.min(...cluster.map((line) => line.y));
    for (const line of pieces) {
      if (line.column === "full") continue;
      const inside = line.y <= top + 1 && line.y >= bottom - 1 && line.size < 9.7;
      const titleAbove = line.y > top && line.y - top < 28 && line.size >= 10 && line.size < 13;
      if (inside || titleAbove) line.column = "full";
    }
  }

  const output: BuiltLine[] = [];
  let band: BuiltLine[] = [];
  const flush = () => {
    const left = band.filter((line) => line.column !== "right").sort((a, b) => b.y - a.y);
    const right = band.filter((line) => line.column === "right").sort((a, b) => b.y - a.y);
    output.push(...left, ...right);
    band = [];
  };
  const orderedPieces = [...pieces].sort((a, b) => b.y - a.y || a.x - b.x);
  for (const line of orderedPieces) {
    if (line.column === "full") {
      flush();
      output.push(line);
    } else band.push(line);
  }
  flush();
  return output;
}

function columnBase(x: number): number {
  return x < GUTTER ? 63 : 313.5;
}

export async function extractLines(pdfPath: string): Promise<FlowLine[]> {
  const data = new Uint8Array(await Bun.file(pdfPath).arrayBuffer());
  const doc = await getDocument({ data, verbosity: 0 }).promise;
  const flow: FlowLine[] = [];

  for (let pageNo = 1; pageNo <= doc.numPages; pageNo++) {
    const page = await doc.getPage(pageNo);
    const content = await page.getTextContent();
    const raw: Span[] = [];
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const run = item as TextRun;
      const text = run.str;
      if (!text || !text.trim()) continue;
      const x = Number(run.transform[4]);
      const y = Number(run.transform[5]);
      if (y < FOOTER_Y) continue;
      if (text.includes("System Reference Document")) continue;
      raw.push({ text, x, y, w: run.width, h: run.height, font: run.fontName, bold: false });
    }
    const bold = boldFontIds(raw);
    for (const span of raw) span.bold = bold.has(span.font);
    for (const line of linesOnPage(raw, pageNo)) {
      const base = columnBase(line.x);
      flow.push({
        page: line.page,
        text: line.text,
        size: Number(line.size.toFixed(1)),
        role: roleFor(line.size),
        indent: line.x > base + 6,
        boldLead: line.boldLead,
        font: line.font,
        cells: line.cells,
        x: Number(line.x.toFixed(1)),
        y: Number(line.y.toFixed(1)),
      });
    }
  }

  return flow;
}

export function sliceSection(lines: FlowLine[], start: RegExp, end: RegExp): FlowLine[] {
  const from = lines.findIndex(
    (line) => start.test(line.text) && (line.role === "chapter" || line.role === "title"),
  );
  if (from < 0) return [];
  let to = lines.findIndex(
    (line, index) =>
      index > from && end.test(line.text) && (line.role === "chapter" || line.role === "title"),
  );
  if (to < 0) to = lines.length;
  return lines.slice(from, to);
}
