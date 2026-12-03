import { Duplex, PDFDocument, PrintScaling } from "pdf-lib";
import { describe, expect, test } from "vite-plus/test";

import { pageSizePt, paperBox } from "@/lib/cards/print";

import { buildCalibrationPdf } from "./calibrationPdf";

describe("buildCalibrationPdf", () => {
  test("the test sheet is two pages at the selected paper size", async () => {
    const paper = paperBox("letter", "landscape");
    const bytes = await buildCalibrationPdf({ paper, flip: "short" });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(2);
    const expected = pageSizePt(paper);
    for (const index of [0, 1]) {
      const size = doc.getPage(index).getSize();
      expect(size.width).toBeCloseTo(expected.width, 3);
      expect(size.height).toBeCloseTo(expected.height, 3);
    }
    const prefs = doc.catalog.getViewerPreferences();
    expect(prefs?.getPrintScaling()).toBe(PrintScaling.None);
    expect(prefs?.getDuplex()).toBe(Duplex.DuplexFlipShortEdge);
  });
});
