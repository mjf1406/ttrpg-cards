import { readFileSync } from "node:fs";

import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test";

import { PAPER_IDS, printPageRule, type PaperOrientation } from "@/lib/cards/print";
import { CARD_SIZES } from "@/lib/spells/appearance";
import { STORAGE_KEYS } from "@/lib/storageKeys";

import {
  fillPage,
  fitGrid,
  mirrorPage,
  normalizePrintPaper,
  paginate,
  paperBox,
  paperForRegion,
  readPrintPaper,
  resolveOrientation,
  writePrintPaper,
} from "./pages";

describe("fitGrid", () => {
  test("poker cards fill a letter page three by three", () => {
    const grid = fitGrid(CARD_SIZES.poker, paperBox("letter", "portrait"));
    expect(grid.cols).toBe(3);
    expect(grid.rows).toBe(3);
    expect(grid.fits).toBe(true);
  });

  test("poker cards fill an A4 page three by three", () => {
    const grid = fitGrid(CARD_SIZES.poker, paperBox("a4", "portrait"));
    expect(grid.cols).toBe(3);
    expect(grid.rows).toBe(3);
    expect(grid.fits).toBe(true);
  });

  test("poker cards use four columns on landscape letter", () => {
    const grid = fitGrid(CARD_SIZES.poker, paperBox("letter", "landscape"));
    expect(grid.cols).toBe(4);
    expect(grid.rows).toBe(2);
    expect(grid.fits).toBe(true);
  });

  test("large cards use two columns and one row on letter", () => {
    const grid = fitGrid(CARD_SIZES.large, paperBox("letter", "portrait"));
    expect(grid.cols).toBe(2);
    expect(grid.rows).toBe(1);
    expect(grid.fits).toBe(true);
  });

  test("a large card does not fit on landscape A5", () => {
    const grid = fitGrid(CARD_SIZES.large, paperBox("a5", "landscape"));
    expect(grid.fits).toBe(false);
  });

  test("the grid sits in the center of the page", () => {
    const card = CARD_SIZES.poker;
    const paper = paperBox("letter", "portrait");
    const grid = fitGrid(card, paper);
    const usedW = grid.cols * card.widthIn + (grid.cols - 1) * grid.gapIn;
    const usedH = grid.rows * card.heightIn + (grid.rows - 1) * grid.gapIn;
    expect(grid.offsetXIn).toBeCloseTo((paper.widthIn - usedW) / 2, 5);
    expect(grid.offsetYIn).toBeCloseTo((paper.heightIn - usedH) / 2, 5);
    expect(grid.offsetXIn).toBeGreaterThan(grid.marginIn);
  });

  test("each card size fits on letter in the expected grid", () => {
    const expected: Record<keyof typeof CARD_SIZES, { cols: number; rows: number }> = {
      poker: { cols: 3, rows: 3 },
      bridge: { cols: 3, rows: 3 },
      max6: { cols: 3, rows: 2 },
      max6w: { cols: 2, rows: 3 },
      tarot: { cols: 2, rows: 2 },
      a7: { cols: 2, rows: 2 },
      index: { cols: 2, rows: 2 },
      max4: { cols: 2, rows: 2 },
      large: { cols: 2, rows: 1 },
    };
    for (const [id, size] of Object.entries(expected)) {
      const grid = fitGrid(
        CARD_SIZES[id as keyof typeof CARD_SIZES],
        paperBox("letter", "portrait"),
      );
      expect(grid.cols, id).toBe(size.cols);
      expect(grid.rows, id).toBe(size.rows);
      expect(grid.fits, id).toBe(true);
    }
  });
});

describe("duplex pages", () => {
  test("the whole deck shares pages", () => {
    const perPage = 9;
    expect(paginate([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], perPage)).toEqual([
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
      [10],
    ]);
  });

  test("long-edge flip reverses each row", () => {
    expect(mirrorPage([1, 2, 3, 4], 3, 3, "long")).toEqual([
      3,
      2,
      1,
      null,
      null,
      4,
      null,
      null,
      null,
    ]);
  });

  test("short-edge flip reverses the row order", () => {
    expect(mirrorPage([1, 2, 3, 4], 3, 3, "short")).toEqual([
      null,
      null,
      null,
      4,
      null,
      null,
      1,
      2,
      3,
    ]);
  });

  test("empty cells keep their places on the front", () => {
    expect(fillPage([1, 2], 2, 2)).toEqual([1, 2, null, null]);
  });
});

describe("normalizePrintPaper", () => {
  test("a stored sheet keeps paper, direction, and cut lines", () => {
    expect(
      normalizePrintPaper({ paperId: "a4", orientation: "landscape", cutMarks: false }),
    ).toEqual({
      paperId: "a4",
      orientation: "landscape",
      cutMarks: false,
      backOffsetMm: { x: 0, y: 0 },
    });
  });

  test("a sheet without cut lines keeps the lines on", () => {
    expect(normalizePrintPaper({ paperId: "letter", orientation: "portrait" }).cutMarks).toBe(true);
  });

  test("automatic orientation stays automatic", () => {
    expect(normalizePrintPaper({ paperId: "a4", orientation: "auto", cutMarks: true })).toEqual({
      paperId: "a4",
      orientation: "auto",
      cutMarks: true,
      backOffsetMm: { x: 0, y: 0 },
    });
  });

  test("a back offset stays inside 15 mm", () => {
    expect(
      normalizePrintPaper({
        paperId: "a4",
        orientation: "portrait",
        cutMarks: true,
        backOffsetMm: { x: 40, y: -2.5 },
      }).backOffsetMm,
    ).toEqual({ x: 15, y: -2.5 });
  });

  test("a missing back offset is zero", () => {
    expect(
      normalizePrintPaper({
        paperId: "letter",
        orientation: "portrait",
        cutMarks: true,
        backOffsetMm: { x: "no", y: null },
      }).backOffsetMm,
    ).toEqual({ x: 0, y: 0 });
  });

  test("a bad sheet falls back to automatic cut lines", () => {
    const paper = normalizePrintPaper(null);
    expect(paper.orientation).toBe("auto");
    expect(paper.cutMarks).toBe(true);
  });
});

describe("resolveOrientation", () => {
  test("automatic uses the direction with more cards", () => {
    expect(resolveOrientation(CARD_SIZES.poker, "letter", "auto")).toBe("portrait");
    expect(resolveOrientation(CARD_SIZES.large, "a4", "auto")).toBe("landscape");
  });

  test("equal counts use portrait", () => {
    expect(resolveOrientation(CARD_SIZES.large, "letter", "auto")).toBe("portrait");
  });

  test("a chosen direction stays", () => {
    expect(resolveOrientation(CARD_SIZES.poker, "letter", "landscape")).toBe("landscape");
  });

  test("a card that fits only one way uses that way", () => {
    expect(resolveOrientation(CARD_SIZES.large, "a5", "auto")).toBe("portrait");
  });
});

describe("paperForRegion", () => {
  test("the time zone wins over the language", () => {
    expect(paperForRegion("Asia/Tokyo", "en-US")).toBe("a4");
    expect(paperForRegion("America/Chicago", "ja-JP")).toBe("letter");
  });

  test("letter zones in Central America and the Philippines stay on letter", () => {
    expect(paperForRegion("America/Costa_Rica", "en-GB")).toBe("letter");
    expect(paperForRegion("Asia/Manila", "en-GB")).toBe("letter");
  });

  test("the language is used only when no time zone is available", () => {
    expect(paperForRegion(undefined, "en-US")).toBe("letter");
    expect(paperForRegion("", "ja-JP")).toBe("a4");
    expect(paperForRegion(undefined, "en")).toBe("letter");
  });
});

describe("readPrintPaper", () => {
  let previous: Storage | undefined;

  beforeEach(() => {
    try {
      previous = globalThis.localStorage;
    } catch {
      previous = undefined;
    }
    const data = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => {
          data.set(key, String(value));
        },
        removeItem: (key: string) => {
          data.delete(key);
        },
        clear: () => {
          data.clear();
        },
        key: (index: number) => [...data.keys()][index] ?? null,
        get length() {
          return data.size;
        },
      },
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: previous,
    });
  });

  test("an old saved paper size is replaced by the region paper", () => {
    localStorage.setItem(
      STORAGE_KEYS.printPaper,
      JSON.stringify({ paperId: "tabloid", orientation: "landscape", cutMarks: false }),
    );
    const language = typeof navigator === "undefined" ? undefined : navigator.language;
    expect(readPrintPaper()).toEqual({
      paperId: paperForRegion(Intl.DateTimeFormat().resolvedOptions().timeZone, language),
      orientation: "landscape",
      cutMarks: false,
      backOffsetMm: { x: 0, y: 0 },
    });
  });

  test("a current saved paper size stays", () => {
    writePrintPaper({
      paperId: "legal",
      orientation: "auto",
      cutMarks: true,
      backOffsetMm: { x: 1.5, y: -4 },
    });
    expect(readPrintPaper()).toEqual({
      paperId: "legal",
      orientation: "auto",
      cutMarks: true,
      backOffsetMm: { x: 1.5, y: -4 },
    });
  });
});

describe("print page rules", () => {
  test("the stylesheet has one page rule for every paper", () => {
    const css = readFileSync(new URL("../../features/cards/cards.css", import.meta.url), "utf8");
    const orientations: PaperOrientation[] = ["portrait", "landscape"];
    for (const id of PAPER_IDS) {
      for (const orientation of orientations) {
        const rule = printPageRule(id, orientation);
        const block = css.match(new RegExp(`@page ${rule.name} \\{[^}]+\\}`))?.[0] ?? "";
        expect(block).toContain(`size: ${rule.size};`);
        expect(block).toContain("margin: 0;");
        expect(css).toContain(`[data-page="${rule.name}"]`);
        expect(css).toContain(`page: ${rule.name};`);
      }
    }
  });
});

describe("paperBox", () => {
  test("page css follows the paper and the direction", () => {
    expect(paperBox("letter", "portrait").pageCss).toBe("letter");
    expect(paperBox("a4", "landscape").pageCss).toBe("A4 landscape");
    expect(paperBox("a4", "landscape").widthIn).toBeGreaterThan(
      paperBox("a4", "landscape").heightIn,
    );
  });
});
