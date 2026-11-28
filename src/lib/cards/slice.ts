import { splitHtmlBlocks } from "@/lib/cards/html";

export type CardSlice = {
  bodyHtml: string;
  extraHtml: string;
};

function wrapTable(head: string, rows: string[], caption = ""): string {
  return `<table>${caption}${head}<tbody>${rows.join("")}</tbody></table>`;
}

function tableParts(block: string): { caption: string; head: string; rows: string[] } | null {
  if (!/^<table\b/i.test(block.trim())) return null;
  const inner = block
    .trim()
    .replace(/^<table\b[^>]*>/i, "")
    .replace(/<\/table>$/i, "");
  const caption = inner.match(/<caption\b[^>]*>[\s\S]*?<\/caption>/i)?.[0] ?? "";
  const thead = inner.match(/<thead\b[^>]*>[\s\S]*?<\/thead>/i)?.[0] ?? "";
  const rest = inner
    .replace(/<caption\b[^>]*>[\s\S]*?<\/caption>/i, "")
    .replace(/<thead\b[^>]*>[\s\S]*?<\/thead>/i, "")
    .replace(/<\/?tbody\b[^>]*>/gi, "");
  const allRows = [...rest.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)].map((match) => match[0]);
  if (thead) return { caption, head: thead, rows: allRows };
  const headerRows: string[] = [];
  const rows: string[] = [];
  for (const row of allRows) {
    if (rows.length === 0 && /<th\b/i.test(row)) headerRows.push(row);
    else rows.push(row);
  }
  return {
    caption,
    head: headerRows.length > 0 ? `<thead>${headerRows.join("")}</thead>` : "",
    rows,
  };
}

function cellWords(row: string): string[][] {
  return [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((match) =>
    (match[1] ?? "").split(/\s+/).filter(Boolean),
  );
}

function splitCells(cells: string[][], parts: number): string[] {
  const repeatFirst = (cells[0]?.length ?? 0) > 0 && (cells[0]?.length ?? 0) <= 4;
  const rows: string[] = [];
  for (let part = 0; part < parts; part += 1) {
    const tds = cells.map((words, index) => {
      if (index === 0 && repeatFirst) return `<td>${words.join(" ")}</td>`;
      const size = Math.max(1, Math.ceil(words.length / parts));
      return `<td>${words.slice(part * size, part * size + size).join(" ")}</td>`;
    });
    if (tds.some((cell) => cell !== "<td></td>")) rows.push(`<tr>${tds.join("")}</tr>`);
  }
  return rows;
}

function expandRow(row: string, head: string, fits: (html: string) => boolean): string[] {
  if (fits(wrapTable(head, [row]))) return [row];
  const cells = cellWords(row);
  if (cells.length === 0) return [row];
  const longest = Math.max(...cells.map((words) => words.length), 1);
  let low = 2;
  let high = longest;
  let found: string[] | null = null;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const pieces = splitCells(cells, mid);
    if (pieces.every((piece) => fits(wrapTable(head, [piece])))) {
      found = pieces;
      high = mid - 1;
    } else low = mid + 1;
  }
  return found ?? [row];
}

/** Keep table markup. Split by row when the whole table is taller than the card. */
function splitTable(block: string, fits: (html: string) => boolean): string[] | null {
  const parts = tableParts(block);
  if (!parts || parts.rows.length === 0) return null;
  const expanded: string[] = [];
  for (const row of parts.rows) expanded.push(...expandRow(row, parts.head, fits));
  const pieces: string[] = [];
  let index = 0;
  while (index < expanded.length) {
    const caption = pieces.length === 0 ? parts.caption : "";
    let low = 1;
    let high = expanded.length - index;
    let best = 1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const html = wrapTable(parts.head, expanded.slice(index, index + mid), caption);
      if (fits(html)) {
        best = mid;
        low = mid + 1;
      } else high = mid - 1;
    }
    pieces.push(wrapTable(parts.head, expanded.slice(index, index + best), caption));
    index += best;
  }
  return pieces;
}

function splitBlock(block: string, fits: (html: string) => boolean): string[] {
  return splitTable(block, fits) ?? splitOversized(block, fits);
}

function splitOversized(block: string, fits: (html: string) => boolean): string[] {
  const text = block
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return [];
  const words = text.split(" ");
  const pages: string[] = [];
  let current: string[] = [];
  for (const word of words) {
    const next = [...current, word];
    const html = `<p>${next.join(" ")}</p>`;
    if (fits(html) || current.length === 0) {
      current = next;
      continue;
    }
    pages.push(`<p>${current.join(" ")}</p>`);
    current = [word];
  }
  if (current.length > 0) pages.push(`<p>${current.join(" ")}</p>`);
  return pages;
}

/** Split a long card body. `fits` is measured against the card body box. */
export function sliceHtml(
  bodyHtml: string,
  extraHtml: string,
  fits: (html: string) => boolean,
  split: boolean,
): CardSlice[] {
  if (!split) {
    return [{ bodyHtml, extraHtml }];
  }

  const blocks = splitHtmlBlocks(bodyHtml);
  const slices: string[][] = [];
  let current: string[] = [];

  const commit = () => {
    if (current.length === 0) return;
    slices.push(current);
    current = [];
  };

  for (const block of blocks) {
    const candidate = [...current, block].join("");
    if (fits(candidate)) {
      current.push(block);
      continue;
    }
    commit();
    if (fits(block)) {
      current = [block];
      continue;
    }
    for (const piece of splitBlock(block, fits)) {
      const withPiece = [...current, piece].join("");
      if (current.length > 0 && fits(withPiece)) current.push(piece);
      else {
        commit();
        current = [piece];
      }
    }
  }
  commit();

  if (slices.length === 0) {
    return [{ bodyHtml: "", extraHtml }];
  }

  return slices.map((parts, index) => ({
    bodyHtml: parts.join(""),
    extraHtml: index === slices.length - 1 ? extraHtml : "",
  }));
}
