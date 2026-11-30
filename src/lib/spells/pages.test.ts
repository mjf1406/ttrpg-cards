import { readFileSync } from "node:fs";

import { describe, expect, test } from "vite-plus/test";

import { PAPER_IDS, printPageRule, type PaperOrientation } from "@/lib/cards/print";
import { CARD_SIZES } from "@/lib/spells/appearance";

import { fillPage, fitGrid, mirrorPage, normalizePrintPaper, paginate, paperBox } from "./pages";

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
    });
  });

  test("a sheet without cut lines keeps the lines on", () => {
    expect(normalizePrintPaper({ paperId: "letter", orientation: "portrait" }).cutMarks).toBe(true);
  });

  test("a bad sheet falls back to portrait cut lines", () => {
    const paper = normalizePrintPaper(null);
    expect(paper.orientation).toBe("portrait");
    expect(paper.cutMarks).toBe(true);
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
