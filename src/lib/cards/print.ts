import { STORAGE_KEYS } from "@/lib/storageKeys";

const MM_PER_INCH = 25.4;

/** Keep cards out of the area most printers cannot mark. */
const MIN_MARGIN_IN = 0.17;

/** Space between cards. Cut marks sit inside this gap. */
const GAP_IN = 0.05;

export const PAPER_IDS = ["letter", "a4", "legal", "tabloid", "a3", "a5"] as const;

export type PaperId = (typeof PAPER_IDS)[number];

export type PaperOrientation = "portrait" | "landscape";

/** `auto` picks the direction that fits the most cards. */
export type PaperOrientationChoice = PaperOrientation | "auto";

/** Shift applied to every back page. Positive x moves right. Positive y moves down. */
export type BackOffsetMm = {
  x: number;
  y: number;
};

export const BACK_OFFSET_LIMIT_MM = 15;

export type PrintPaperChoice = {
  paperId: PaperId;
  orientation: PaperOrientationChoice;
  cutMarks: boolean;
  backOffsetMm: BackOffsetMm;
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

/** Regions that print on US Letter, including Central America. */
const LETTER_REGIONS = new Set([
  "us",
  "ca",
  "mx",
  "ph",
  "bz",
  "gt",
  "sv",
  "hn",
  "ni",
  "cr",
  "pa",
  "pr",
  "gu",
  "vi",
  "as",
  "mp",
]);

/**
 * IANA zones that print on US Letter.
 * Prefixes cover the rest of the United States, Canada, and Mexico.
 */
const LETTER_ZONES = new Set([
  "America/Adak",
  "America/Anchorage",
  "America/Atikokan",
  "America/Bahia_Banderas",
  "America/Belize",
  "America/Blanc-Sablon",
  "America/Boise",
  "America/Cambridge_Bay",
  "America/Cancun",
  "America/Chicago",
  "America/Chihuahua",
  "America/Ciudad_Juarez",
  "America/Coral_Harbour",
  "America/Costa_Rica",
  "America/Creston",
  "America/Dawson",
  "America/Dawson_Creek",
  "America/Denver",
  "America/Detroit",
  "America/Edmonton",
  "America/El_Salvador",
  "America/Fort_Nelson",
  "America/Glace_Bay",
  "America/Goose_Bay",
  "America/Guatemala",
  "America/Halifax",
  "America/Hermosillo",
  "America/Honolulu",
  "America/Inuvik",
  "America/Iqaluit",
  "America/Juneau",
  "America/Los_Angeles",
  "America/Managua",
  "America/Matamoros",
  "America/Mazatlan",
  "America/Menominee",
  "America/Merida",
  "America/Metlakatla",
  "America/Mexico_City",
  "America/Moncton",
  "America/Monterrey",
  "America/New_York",
  "America/Nipigon",
  "America/Nome",
  "America/Ojinaga",
  "America/Panama",
  "America/Pangnirtung",
  "America/Phoenix",
  "America/Puerto_Rico",
  "America/Rainy_River",
  "America/Rankin_Inlet",
  "America/Regina",
  "America/Resolute",
  "America/Sitka",
  "America/St_Johns",
  "America/St_Thomas",
  "America/Swift_Current",
  "America/Tegucigalpa",
  "America/Thunder_Bay",
  "America/Tijuana",
  "America/Toronto",
  "America/Vancouver",
  "America/Virgin",
  "America/Whitehorse",
  "America/Winnipeg",
  "America/Yakutat",
  "America/Yellowknife",
  "Asia/Manila",
  "Pacific/Guam",
  "Pacific/Honolulu",
  "Pacific/Pago_Pago",
  "Pacific/Saipan",
]);

const LETTER_ZONE_PREFIXES = [
  "US/",
  "Canada/",
  "Mexico/",
  "America/Indiana/",
  "America/Kentucky/",
  "America/North_Dakota/",
];

export type PaperBox = {
  widthIn: number;
  heightIn: number;
  pageCss: string;
};

export type PageGrid = {
  cols: number;
  rows: number;
  gapIn: number;
  /** Minimum edge kept clear when counting cards. Not the printed inset. */
  marginIn: number;
  /** Inset that centers the grid. Equal on the left and the right. */
  offsetXIn: number;
  /** Inset that centers the grid. Equal on the top and the bottom. */
  offsetYIn: number;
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

function spanIn(count: number, item: number, gap: number): number {
  return count * item + Math.max(0, count - 1) * gap;
}

/** Half of the spare paper. A flip maps one edge onto the other, so the two edges must match. */
function centerOffset(pageIn: number, count: number, item: number, gap: number): number {
  return (pageIn - spanIn(count, item, gap)) / 2;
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
  const cols = countAcross(innerW, card.widthIn, gap);
  const rows = countAcross(innerH, card.heightIn, gap);
  return {
    cols,
    rows,
    gapIn: gap,
    marginIn: margin,
    offsetXIn: centerOffset(paper.widthIn, cols, card.widthIn, gap),
    offsetYIn: centerOffset(paper.heightIn, rows, card.heightIn, gap),
    pageWidthIn: paper.widthIn,
    pageHeightIn: paper.heightIn,
    fits: card.widthIn <= innerW + 1e-4 && card.heightIn <= innerH + 1e-4,
  };
}

/**
 * Direction used for the sheet.
 * `auto` uses the direction with more cards. Equal counts use portrait.
 */
export function resolveOrientation(
  card: { widthIn: number; heightIn: number },
  paperId: PaperId,
  choice: PaperOrientationChoice,
): PaperOrientation {
  if (choice !== "auto") return choice;
  const portrait = fitGrid(card, paperBox(paperId, "portrait"));
  const landscape = fitGrid(card, paperBox(paperId, "landscape"));
  const portraitCount = portrait.fits ? portrait.cols * portrait.rows : 0;
  const landscapeCount = landscape.fits ? landscape.cols * landscape.rows : 0;
  return landscapeCount > portraitCount ? "landscape" : "portrait";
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
  grid: { cols: number; gapIn: number; offsetXIn: number; offsetYIn: number },
  card: { widthIn: number; heightIn: number },
  slot: number,
): BoxPt {
  const cols = Math.max(1, grid.cols);
  const col = slot % cols;
  const row = Math.floor(slot / cols);
  const size = cardSizePt(card);
  const gap = inchesToPt(grid.gapIn);
  const offsetX = inchesToPt(grid.offsetXIn);
  const offsetY = inchesToPt(grid.offsetYIn);
  return {
    x: offsetX + col * (size.width + gap),
    y: offsetY + row * (size.height + gap),
    width: size.width,
    height: size.height,
  };
}

function isLetterZone(timeZone: string): boolean {
  if (LETTER_ZONES.has(timeZone)) return true;
  return LETTER_ZONE_PREFIXES.some((prefix) => timeZone.startsWith(prefix));
}

function letterFromLanguage(language: string | undefined): boolean {
  if (!language) return false;
  const locale = language.toLowerCase().replace(/_/g, "-");
  if (locale === "en") return true;
  const region = locale.split("-")[1] ?? "";
  return LETTER_REGIONS.has(region);
}

/**
 * Paper for this place. The time zone wins.
 * The language is used only when no time zone is available.
 */
export function paperForRegion(
  timeZone: string | undefined,
  language: string | undefined,
): PaperId {
  const zone = timeZone?.trim();
  if (zone) return isLetterZone(zone) ? "letter" : "a4";
  return letterFromLanguage(language) ? "letter" : "a4";
}

function defaultPaperId(): PaperId {
  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    timeZone = undefined;
  }
  const language = typeof navigator === "undefined" ? undefined : navigator.language;
  return paperForRegion(timeZone, language);
}

function isOrientationChoice(value: unknown): value is PaperOrientationChoice {
  return value === "portrait" || value === "landscape" || value === "auto";
}

/** Keep a measured shift inside the ruler range. A bad value becomes 0. */
export function clampBackOffsetMm(value: unknown): number {
  const number = typeof value === "number" ? value : Number.NaN;
  if (!Number.isFinite(number)) return 0;
  return Math.min(BACK_OFFSET_LIMIT_MM, Math.max(-BACK_OFFSET_LIMIT_MM, number));
}

function readBackOffset(value: unknown): BackOffsetMm {
  if (!isRecord(value)) return { x: 0, y: 0 };
  return { x: clampBackOffsetMm(value.x), y: clampBackOffsetMm(value.y) };
}

export function normalizePrintPaper(value: unknown): PrintPaperChoice {
  const fallback: PrintPaperChoice = {
    paperId: defaultPaperId(),
    orientation: "auto",
    cutMarks: true,
    backOffsetMm: { x: 0, y: 0 },
  };
  if (!value || typeof value !== "object") return fallback;
  const record = value as {
    paperId?: unknown;
    orientation?: unknown;
    cutMarks?: unknown;
    backOffsetMm?: unknown;
  };
  return {
    paperId: isPaperId(record.paperId) ? record.paperId : fallback.paperId,
    orientation: isOrientationChoice(record.orientation) ? record.orientation : "auto",
    cutMarks: typeof record.cutMarks === "boolean" ? record.cutMarks : true,
    backOffsetMm: readBackOffset(record.backOffsetMm),
  };
}

/** Stored print settings. Version 2 drops a paper size saved before region detection. */
const PRINT_PAPER_VERSION = 2;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function readPrintPaper(): PrintPaperChoice {
  if (typeof localStorage === "undefined") return normalizePrintPaper(undefined);
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.printPaper);
    if (!raw) return normalizePrintPaper(undefined);
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.v !== PRINT_PAPER_VERSION) {
      const legacy = isRecord(parsed) ? parsed : {};
      return normalizePrintPaper({
        orientation: legacy.orientation,
        cutMarks: legacy.cutMarks,
      });
    }
    return normalizePrintPaper(parsed);
  } catch {
    return normalizePrintPaper(undefined);
  }
}

export function writePrintPaper(choice: PrintPaperChoice): void {
  localStorage.setItem(
    STORAGE_KEYS.printPaper,
    JSON.stringify({ v: PRINT_PAPER_VERSION, ...choice }),
  );
}
