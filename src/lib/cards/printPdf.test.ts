import {
  decodePDFRawStream,
  Duplex,
  PDFArray,
  PDFDocument,
  PDFRawStream,
  PrintScaling,
} from "pdf-lib";
import { describe, expect, test } from "vite-plus/test";

import { CARD_SIZES } from "@/lib/cards/appearance";
import {
  cardSizePt,
  fitGrid,
  mirrorPage,
  pageSizePt,
  paperBox,
  slotBoxPt,
  type PaperId,
  type PaperOrientation,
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

  test("a flipped back lands on the same spot as the front", () => {
    const papers: PaperId[] = ["letter", "a4"];
    const orientations: PaperOrientation[] = ["portrait", "landscape"];
    const flips = ["long", "short"] as const;
    for (const paperId of papers) {
      for (const orientation of orientations) {
        for (const flip of flips) {
          const paper = paperBox(paperId, orientation);
          const grid = fitGrid(CARD_SIZES.poker, paper);
          const card = CARD_SIZES.poker;
          const page = pageSizePt(paper);
          const ids = Array.from({ length: grid.cols * grid.rows }, (_, index) => index + 1);
          const back = mirrorPage(ids, grid.cols, grid.rows, flip);
          for (const id of ids) {
            const front = slotBoxPt(grid, card, id - 1);
            const backBox = slotBoxPt(grid, card, back.indexOf(id));
            const label = `${paperId} ${orientation} ${flip} card ${id}`;
            if (flip === "long") {
              expect(page.width - backBox.x - backBox.width, label).toBeCloseTo(front.x, 4);
              expect(backBox.y, label).toBeCloseTo(front.y, 4);
            } else {
              expect(page.height - backBox.y - backBox.height, label).toBeCloseTo(front.y, 4);
              expect(backBox.x, label).toBeCloseTo(front.x, 4);
            }
          }
        }
      }
    }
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
      backOffsetMm: { x: 0, y: 0 },
      sheets: [{ face: "front", cards: [{ slot: 0, png: TINY_PNG }] }],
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
      backOffsetMm: { x: 0, y: 0 },
      sheets: [{ face: "front", cards: [] }],
    });
    const doc = await PDFDocument.load(bytes);
    expect(doc.catalog.getViewerPreferences()?.getDuplex()).toBe(Duplex.DuplexFlipShortEdge);
  });

  test("a back sheet moves by the offset and a front sheet stays", async () => {
    const paper = paperBox("a4", "portrait");
    const grid = fitGrid(CARD_SIZES.poker, paper);
    const card = CARD_SIZES.poker;
    const offset = { x: 10, y: -5 };
    const bytes = await buildPrintPdf({
      paper,
      grid,
      card,
      cutMarks: false,
      flip: "long",
      backOffsetMm: offset,
      sheets: [
        { face: "front", cards: [{ slot: 0, png: TINY_PNG }] },
        { face: "back", cards: [{ slot: 0, png: TINY_PNG }] },
      ],
    });
    const doc = await PDFDocument.load(bytes);
    const box = slotBoxPt(grid, card, 0);
    const page = pageSizePt(paper);
    const front = imageOrigin(doc, 0);
    const back = imageOrigin(doc, 1);
    const expectedY = page.height - box.y - box.height;
    const mm = 72 / 25.4;
    expect(front.x).toBeCloseTo(box.x, 2);
    expect(front.y).toBeCloseTo(expectedY, 2);
    expect(back.x).toBeCloseTo(box.x + offset.x * mm, 2);
    expect(back.y).toBeCloseTo(expectedY - offset.y * mm, 2);
  });
});

function imageOrigin(doc: PDFDocument, pageIndex: number): { x: number; y: number } {
  const contents = doc.getPage(pageIndex).node.Contents();
  if (!(contents instanceof PDFArray)) throw new Error("No content array");
  let text = "";
  for (let index = 0; index < contents.size(); index += 1) {
    const stream = doc.context.lookup(contents.get(index));
    if (!(stream instanceof PDFRawStream)) continue;
    text += new TextDecoder().decode(decodePDFRawStream(stream).decode());
  }
  const match = /1 0 0 1 (-?[\d.]+) (-?[\d.]+) cm/.exec(text);
  if (!match?.[1] || !match[2]) throw new Error(text);
  return { x: Number(match[1]), y: Number(match[2]) };
}
