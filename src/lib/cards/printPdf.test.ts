import { Duplex, PDFDocument, PrintScaling } from "pdf-lib";
import { describe, expect, test } from "vite-plus/test";

import { CARD_SIZES } from "@/lib/cards/appearance";
import {
  cardSizePt,
  fitGrid,
  mirrorPage,
  pageSizePt,
  paperBox,
  slotBoxPt,
} from "@/lib/cards/print";

import { buildPrintPdf } from "./printPdf";

const TINY_PNG = Uint8Array.from(
  atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  ),
  (char) => char.charCodeAt(0),
);

describe("print positions", () => {
  test("a poker card is 180 pt by 252 pt", () => {
    expect(cardSizePt(CARD_SIZES.poker)).toEqual({ width: 180, height: 252 });
  });

  test("A4 is the paper size in points", () => {
    const paper = paperBox("a4", "portrait");
    const size = pageSizePt(paper);
    expect(size.width).toBeCloseTo((210 / 25.4) * 72, 5);
    expect(size.height).toBeCloseTo((297 / 25.4) * 72, 5);
    expect(size.width).toBeCloseTo(595.28, 1);
    expect(size.height).toBeCloseTo(841.89, 1);
  });

  test("a long-edge back uses the same boxes as the front", () => {
    const paper = paperBox("a4", "portrait");
    const grid = fitGrid(CARD_SIZES.poker, paper);
    const card = CARD_SIZES.poker;
    expect(grid.cols).toBe(3);
    const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const boxes = ids.map((_, slot) => slotBoxPt(grid, card, slot));
    const back = mirrorPage(ids, grid.cols, grid.rows, "long");
    const backBoxes = back.map((_, slot) => slotBoxPt(grid, card, slot));
    expect(backBoxes).toEqual(boxes);

    const backSlot = back.indexOf(1);
    expect(backSlot).toBe(grid.cols - 1);
    expect(slotBoxPt(grid, card, backSlot)).toEqual(boxes[grid.cols - 1]);
    expect(boxes[0]?.x).toBeCloseTo(0.17 * 72, 5);
    expect(boxes[0]?.y).toBeCloseTo(0.17 * 72, 5);
    expect(boxes[0]?.width).toBe(180);
    expect(boxes[0]?.height).toBe(252);
  });
});

describe("buildPrintPdf", () => {
  test("the page is A4 and asks for actual size on the long edge", async () => {
    const paper = paperBox("a4", "portrait");
    const grid = fitGrid(CARD_SIZES.poker, paper);
    const bytes = await buildPrintPdf({
      paper,
      grid,
      card: CARD_SIZES.poker,
      cutMarks: true,
      flip: "long",
      sheets: [{ cards: [{ slot: 0, png: TINY_PNG }] }],
    });
    const doc = await PDFDocument.load(bytes);
    const size = doc.getPage(0).getSize();
    const expected = pageSizePt(paper);
    expect(size.width).toBeCloseTo(expected.width, 3);
    expect(size.height).toBeCloseTo(expected.height, 3);
    const prefs = doc.catalog.getViewerPreferences();
    expect(prefs?.getPrintScaling()).toBe(PrintScaling.None);
    expect(prefs?.getDuplex()).toBe(Duplex.DuplexFlipLongEdge);
    expect(prefs?.getPickTrayByPDFSize()).toBe(true);
  });

  test("a short-edge back asks for a short-edge flip", async () => {
    const paper = paperBox("a4", "portrait");
    const grid = fitGrid(CARD_SIZES.poker, paper);
    const bytes = await buildPrintPdf({
      paper,
      grid,
      card: CARD_SIZES.poker,
      cutMarks: false,
      flip: "short",
      sheets: [{ cards: [] }],
    });
    const doc = await PDFDocument.load(bytes);
    expect(doc.catalog.getViewerPreferences()?.getDuplex()).toBe(Duplex.DuplexFlipShortEdge);
  });
});
