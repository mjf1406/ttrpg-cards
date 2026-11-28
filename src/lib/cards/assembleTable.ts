export type TableFragment = { text: string; x: number };

/** A text line with column positions. `cells` is set when a wide gap splits the line. */
export type TableLine = {
  text: string;
  x: number;
  /** Baseline. Higher values are higher on the page. */
  y: number;
  page: number;
  cells: TableFragment[] | null;
};

export type AssembledTable = {
  name: string;
  columns: string[];
  rows: string[][];
  /** Footnote that sat under the table, such as a star note. */
  raw?: string;
};

const ROW_KEY = /^(?:\d{1,3}|\d{1,3}[–—-]\d{1,3})$/;
const DICE = /\d+d\d+/;
const GUTTER = 300;

function joinCell(parts: string[]): string {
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

function fragments(line: TableLine): TableFragment[] {
  if (line.cells && line.cells.length >= 2) {
    return line.cells
      .map((cell) => ({ x: cell.x, text: cell.text.trim() }))
      .filter((cell) => cell.text.length > 0)
      .sort((a, b) => a.x - b.x);
  }
  const text = line.text.trim();
  if (!text) return [];
  return [{ x: line.x, text }];
}

function isRowKey(text: string): boolean {
  return ROW_KEY.test(text.trim());
}

function isWrapText(text: string): boolean {
  return /^[(a-z"“]/.test(text.trim());
}

function isColumnDie(text: string): boolean {
  return /^1d(?:4|6|8|10|12|20|100)$/.test(text.trim());
}

function isDataFragment(text: string): boolean {
  const value = text.trim();
  if (isColumnDie(value)) return false;
  return isRowKey(value) || DICE.test(value) || /^[—–-]$/.test(value);
}

function headerLineCount(lines: TableLine[]): number {
  let count = 0;
  let sawWide = false;
  for (const line of lines) {
    const parts = fragments(line);
    if (parts.length === 0) continue;
    if (parts.some((part) => isDataFragment(part.text))) break;
    const wide = parts.length >= 2;
    if (sawWide && wide && parts.some((part) => part.text.length > 18)) break;
    if (sawWide && !wide) {
      const only = parts[0]?.text.trim() ?? "";
      const stackedHeader =
        parts.length === 1 && only.length > 0 && only.length <= 20 && !isWrapText(only);
      if (!stackedHeader) break;
      count += 1;
      continue;
    }
    if (count >= 4) break;
    if (wide) sawWide = true;
    count += 1;
  }
  return count;
}

function anchorsFrom(lines: TableLine[]): number[] {
  const marks: number[] = [];
  for (const line of lines) {
    for (const part of fragments(line)) marks.push(part.x);
  }
  marks.sort((a, b) => a - b);
  const anchors: number[] = [];
  for (const mark of marks) {
    const last = anchors.at(-1);
    if (last === undefined || mark - last > 16) anchors.push(mark);
  }
  return anchors;
}

function origin(x: number): number {
  return x >= GUTTER ? 313 : 63;
}

function shiftFragments(parts: TableFragment[], anchors: number[]): TableFragment[] {
  if (parts.length === 0 || anchors.length === 0) return parts;
  const minF = Math.min(...parts.map((part) => part.x));
  const maxF = Math.max(...parts.map((part) => part.x));
  if (minF < GUTTER && maxF >= GUTTER) return parts;
  const minA = anchors[0]!;
  const maxA = anchors.at(-1)!;
  const delta = origin(minA) - origin(minF);
  if (delta === 0) return parts;
  if (maxF < minA - 36 || minF > maxA + 36) {
    return parts.map((part) => ({ ...part, x: part.x + delta }));
  }
  return parts;
}

function place(parts: TableFragment[], anchors: number[]): string[] {
  const cells = anchors.map(() => "");
  const bounds = anchors.map((anchor, index) => {
    const prev = anchors[index - 1];
    const next = anchors[index + 1];
    const start = prev === undefined ? Number.NEGATIVE_INFINITY : (prev + anchor) / 2;
    const end = next === undefined ? Number.POSITIVE_INFINITY : (anchor + next) / 2;
    return { start, end };
  });
  for (const part of [...parts].sort((a, b) => a.x - b.x)) {
    const index = bounds.findIndex((bound) => part.x >= bound.start && part.x < bound.end);
    const column = index >= 0 ? index : anchors.length - 1;
    cells[column] = joinCell([cells[column] ?? "", part.text]);
  }
  return cells;
}

function sameRow(left: string[], right: string[]): boolean {
  return (
    left.length === right.length &&
    left.every((cell, index) => cell.trim() === (right[index]?.trim() ?? ""))
  );
}

function startsRow(placed: string[], current: string[] | null): boolean {
  if (!current) return true;
  const key = placed[0]?.trim() ?? "";
  if (!key) return false;
  if (isWrapText(key)) return false;
  if (isRowKey(key)) return true;
  return placed.filter((cell) => cell.trim()).length >= 2;
}

function spansGutter(line: TableLine): boolean {
  const parts = fragments(line);
  return parts.some((part) => part.x < 250) && parts.some((part) => part.x >= GUTTER);
}

function isWideTable(lines: TableLine[]): boolean {
  return lines.some((line) => spansGutter(line));
}

/** Put cells from the same baseline back on one line. A wide table is read left column, then right. */
function prepareLines(lines: TableLine[]): TableLine[] {
  if (!isWideTable(lines)) return lines;
  const sorted = [...lines].sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x);
  const groups: TableLine[][] = [];
  for (const line of sorted) {
    const last = groups.at(-1);
    const prev = last?.[0];
    if (last && prev && prev.page === line.page && Math.abs(prev.y - line.y) <= 2) last.push(line);
    else groups.push([line]);
  }
  return groups.map((group) => {
    const parts = group.flatMap((line) => fragments(line)).sort((a, b) => a.x - b.x);
    return {
      text: parts.map((part) => part.text).join(" "),
      x: Math.min(...group.map((line) => line.x)),
      y: group[0]!.y,
      page: group[0]!.page,
      cells: parts.length >= 2 ? parts : null,
    };
  });
}

function plain(text: string): string {
  return text
    .replace(/[()*†]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** A later column repeats the header as short fragments. Those fragments are not rows. */
function echoesHeader(placed: string[], headers: string[]): boolean {
  const first = placed[0]?.trim() ?? "";
  if (isRowKey(first) || /^[—–-]$/.test(first)) return false;
  const filled = placed
    .map((cell, index) => ({ cell: plain(cell), header: plain(headers[index] ?? "") }))
    .filter((pair) => pair.cell.length > 0);
  if (filled.length < 2) return false;
  return filled.every(
    (pair) =>
      pair.header.length > 0 &&
      (pair.header.includes(pair.cell) || pair.cell.includes(pair.header)),
  );
}

function footnote(placed: string[]): string | null {
  const texts = placed.map((cell) => cell.trim()).filter(Boolean);
  if (texts.length === 1 && /^[*†]/.test(texts[0] ?? "")) return texts[0] ?? null;
  return null;
}

/** Rebuild a table whose cells wrap onto later lines. */
export function assembleTable(name: string, lines: TableLine[]): AssembledTable {
  const usable = prepareLines(lines.filter((line) => line.text.trim().length > 0));
  if (usable.length === 0) return { name, columns: [], rows: [] };

  const headerCount = headerLineCount(usable);
  const headerLines = usable.slice(0, headerCount);
  const bodyLines = usable.slice(headerCount);
  let anchors = anchorsFrom(headerLines);
  if (anchors.length === 0) {
    anchors = anchorsFrom(bodyLines.filter((line) => fragments(line).length >= 2).slice(0, 2));
  }
  if (anchors.length === 0) anchors = [usable[0]?.x ?? 0];

  const headerCells = anchors.map(() => "");
  for (const line of headerLines) {
    const placed = place(shiftFragments(fragments(line), anchors), anchors);
    for (let index = 0; index < anchors.length; index += 1) {
      if (placed[index]) headerCells[index] = joinCell([headerCells[index] ?? "", placed[index]]);
    }
  }

  const rows: string[][] = [];
  const notes: string[] = [];
  let current: string[] | null = null;
  let inNote = false;
  const push = () => {
    if (current && current.some((cell) => cell.trim())) rows.push(current);
    current = null;
  };

  for (const line of bodyLines) {
    const placed = place(shiftFragments(fragments(line), anchors), anchors);
    if (echoesHeader(placed, headerCells)) continue;
    const note = footnote(placed);
    if (note) {
      notes.push(note);
      inNote = true;
      continue;
    }
    if (inNote && !startsRow(placed, [""])) {
      const text = placed
        .map((cell) => cell.trim())
        .filter(Boolean)
        .join(" ");
      if (text) notes.push(text);
      continue;
    }
    inNote = false;
    if (headerCells.some((cell) => cell.trim()) && sameRow(placed, headerCells)) continue;
    if (startsRow(placed, current)) {
      push();
      current = placed;
      continue;
    }
    if (!current) {
      current = placed;
      continue;
    }
    for (let index = 0; index < current.length; index += 1) {
      if (placed[index]) current[index] = joinCell([current[index] ?? "", placed[index] ?? ""]);
    }
  }
  push();

  let columns = headerCells.map((cell) => cell.trim().replace(/\*$/, ""));
  if (columns.every((cell) => cell.length === 0) && rows.length > 0) {
    const first = rows[0] ?? [];
    const headerLike = first.every((cell) => !isDataFragment(cell) && cell.length <= 24);
    if (headerLike) {
      columns = first.map((cell) => cell.trim());
      rows.shift();
    }
  }

  const width = columns.length;
  const padded = rows.map((row) => {
    const next = row.slice(0, width);
    while (next.length < width) next.push("");
    return next;
  });
  const note = notes.length > 0 ? notes.join(" ") : undefined;
  return note ? { name, columns, rows: padded, raw: note } : { name, columns, rows: padded };
}
