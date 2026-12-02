import { STORAGE_KEYS } from "@/lib/storageKeys";

const MM_PER_INCH = 25.4;

/** Keep cards out of the area most printers cannot mark. */
const MIN_MARGIN_IN = 0.17;

/** Space between cards. Cut marks sit inside this gap. */
const GAP_IN = 0.05;

export const PAPER_IDS = ["letter", "a4", "legal", "tabloid", "a3", "a5"] as const;

export type PaperId = (typeof PAPER_IDS)[number];

export type PaperOrientation = "portrait" | "landscape";

export type PrintPaperChoice = {
  paperId: PaperId;
  orientation: PaperOrientation;
  cutMarks: boolean;
};

type PaperSpec = {
  widthIn: number;
  heightIn: number;
  css: string;
};

const PAPER: Record<PaperId, PaperSpec> = {
  letter: { widthIn: 8.5, heightIn: 11, css: "letter" },
  legal: { widthIn: 8.5, heightIn: 14, css: "legal" },
  tabloid: { widthIn: 11, heightIn: 17, css: "tabloid" },
  a4: { widthIn: 210 / MM_PER_INCH, heightIn: 297 / MM_PER_INCH, css: "A4" },
  a5: { widthIn: 148 / MM_PER_INCH, heightIn: 210 / MM_PER_INCH, css: "A5" },
  a3: { widthIn: 297 / MM_PER_INCH, heightIn: 420 / MM_PER_INCH, css: "A3" },
};

const LETTER_REGIONS = new Set(["us", "ca", "mx", "ph"]);

export type PaperBox = {
  widthIn: number;
  heightIn: number;
  pageCss: string;
};

export type PageGrid = {
  cols: number;
  rows: number;
  gapIn: number;
  marginIn: number;
  pageWidthIn: number;
  pageHeightIn: number;
  fits: boolean;
};

export function isPaperId(value: unknown): value is PaperId {
  return typeof value === "string" && (PAPER_IDS as readonly string[]).includes(value);
}

export function paginate<T>(items: readonly T[], perPage: number): T[][] {
  if (perPage <= 0) return [];
  const pages: T[][] = [];
  for (let index = 0; index < items.length; index += perPage) {
    pages.push(items.slice(index, index + perPage));
  }
  return pages;
}

/** Pad a page so every grid cell exists. Empty cells keep duplex alignment. */
export function fillPage<T>(items: readonly T[], cols: number, rows: number): Array<T | null> {
  const slots = Math.max(0, cols) * Math.max(0, rows);
  const padded: Array<T | null> = items.slice(0, slots);
  while (padded.length < slots) padded.push(null);
  return padded;
}

/** Mirror a page so the back lines up after a long-edge or short-edge flip. */
export function mirrorPage<T>(
  items: readonly T[],
  cols: number,
  rows: number,
  flip: "long" | "short",
): Array<T | null> {
  const padded = fillPage(items, cols, rows);
  const grid: Array<Array<T | null>> = [];
  for (let row = 0; row < rows; row += 1) {
    grid.push(padded.slice(row * cols, (row + 1) * cols));
  }
  const mirrored = flip === "long" ? grid.map((row) => [...row].reverse()) : [...grid].reverse();
  return mirrored.flat();
}

export function paperBox(id: PaperId, orientation: PaperOrientation): PaperBox {
  const spec = PAPER[id];
  const landscape = orientation === "landscape";
  return {
    widthIn: landscape ? spec.heightIn : spec.widthIn,
    heightIn: landscape ? spec.widthIn : spec.heightIn,
    pageCss: landscape ? `${spec.css} landscape` : spec.css,
  };
}

/** Named `@page` rule in `cards.css`. The print sheet points at this name. */
export function printPageRule(
  id: PaperId,
  orientation: PaperOrientation,
): { name: string; size: string } {
  return {
    name: `spell-${id}-${orientation}`,
    size: `${PAPER[id].css} ${orientation}`,
  };
}

function countAcross(available: number, item: number, gap: number): number {
  if (available <= 0 || item <= 0) return 1;
  let count = Math.floor((available + gap) / (item + gap) + 1e-4);
  if (count < 1) count = 1;
  while (count > 1 && count * item + (count - 1) * gap > available + 0.01) {
    count -= 1;
  }
  return count;
}

/** How many cards of this size fit on this paper, in columns and rows. */
export function fitGrid(
  card: { widthIn: number; heightIn: number },
  paper: { widthIn: number; heightIn: number },
): PageGrid {
  const margin = MIN_MARGIN_IN;
  const gap = GAP_IN;
  const innerW = paper.widthIn - margin * 2;
  const innerH = paper.heightIn - margin * 2;
  return {
    cols: countAcross(innerW, card.widthIn, gap),
    rows: countAcross(innerH, card.heightIn, gap),
    gapIn: gap,
    marginIn: margin,
    pageWidthIn: paper.widthIn,
    pageHeightIn: paper.heightIn,
    fits: card.widthIn <= innerW + 1e-4 && card.heightIn <= innerH + 1e-4,
  };
}

const POINTS_PER_INCH = 72;

export type BoxPt = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function inchesToPt(inches: number): number {
  return inches * POINTS_PER_INCH;
}

/** Card size in PDF points. A poker card is 180 by 252. */
export function cardSizePt(card: { widthIn: number; heightIn: number }): {
  width: number;
  height: number;
} {
  return { width: inchesToPt(card.widthIn), height: inchesToPt(card.heightIn) };
}

/** Paper size in PDF points. */
export function pageSizePt(paper: { widthIn: number; heightIn: number }): {
  width: number;
  height: number;
} {
  return { width: inchesToPt(paper.widthIn), height: inchesToPt(paper.heightIn) };
}

/**
 * One grid cell in PDF points. The origin is the top-left of the page.
 * Slot 0 is the top-left cell. The same slot keeps the same box on the back.
 */
export function slotBoxPt(
  grid: { cols: number; gapIn: number; marginIn: number },
  card: { widthIn: number; heightIn: number },
  slot: number,
): BoxPt {
  const cols = Math.max(1, grid.cols);
  const col = slot % cols;
  const row = Math.floor(slot / cols);
  const size = cardSizePt(card);
  const gap = inchesToPt(grid.gapIn);
  const margin = inchesToPt(grid.marginIn);
  return {
    x: margin + col * (size.width + gap),
    y: margin + row * (size.height + gap),
    width: size.width,
    height: size.height,
  };
}

function defaultPaperId(): PaperId {
  if (typeof navigator === "undefined") return "letter";
  const locale = navigator.language.toLowerCase();
  const region = locale.split("-")[1] ?? "";
  if (LETTER_REGIONS.has(region) || locale === "en") return "letter";
  return "a4";
}

export function normalizePrintPaper(value: unknown): PrintPaperChoice {
  const fallback: PrintPaperChoice = {
    paperId: defaultPaperId(),
    orientation: "portrait",
    cutMarks: true,
  };
  if (!value || typeof value !== "object") return fallback;
  const record = value as { paperId?: unknown; orientation?: unknown; cutMarks?: unknown };
  return {
    paperId: isPaperId(record.paperId) ? record.paperId : fallback.paperId,
    orientation: record.orientation === "landscape" ? "landscape" : "portrait",
    cutMarks: typeof record.cutMarks === "boolean" ? record.cutMarks : true,
  };
}

export function readPrintPaper(): PrintPaperChoice {
  if (typeof localStorage === "undefined") return normalizePrintPaper(undefined);
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.printPaper);
    if (!raw) return normalizePrintPaper(undefined);
    return normalizePrintPaper(JSON.parse(raw) as unknown);
  } catch {
    return normalizePrintPaper(undefined);
  }
}

export function writePrintPaper(choice: PrintPaperChoice): void {
  localStorage.setItem(STORAGE_KEYS.printPaper, JSON.stringify(choice));
}
