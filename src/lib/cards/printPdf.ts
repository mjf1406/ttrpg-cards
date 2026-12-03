import { Duplex, PDFDocument, PrintScaling, rgb, type PDFPage } from "pdf-lib";

import { captureNodePng } from "@/lib/cards/captureSheet";
import {
  pageSizePt,
  slotBoxPt,
  type BackOffsetMm,
  type BoxPt,
  type PageGrid,
} from "@/lib/cards/print";

/** Cut ticks stay inside the 0.05 in gap. */
const CUT_TICK_IN = 0.02;
const CUT_TICK_PT = CUT_TICK_IN * 72;
const CUT_COLOR = rgb(168 / 255, 162 / 255, 158 / 255);

export type PrintCardImage = {
  png: Uint8Array;
  slot: number;
};

export type PrintSheetImages = {
  face: "front" | "back";
  cards: readonly PrintCardImage[];
};

type PrintPdfInput = {
  paper: { widthIn: number; heightIn: number };
  grid: Pick<PageGrid, "cols" | "gapIn" | "offsetXIn" | "offsetYIn">;
  card: { widthIn: number; heightIn: number };
  sheets: readonly PrintSheetImages[];
  cutMarks: boolean;
  flip: "long" | "short" | null;
  backOffsetMm: BackOffsetMm;
};

const POINTS_PER_MM = 72 / 25.4;

function shiftedBox(box: BoxPt, face: "front" | "back", offsetMm: BackOffsetMm): BoxPt {
  if (face !== "back") return box;
  return {
    ...box,
    x: box.x + offsetMm.x * POINTS_PER_MM,
    y: box.y + offsetMm.y * POINTS_PER_MM,
  };
}

function drawCutMarks(page: PDFPage, box: BoxPt, pageHeight: number): void {
  const left = box.x;
  const right = box.x + box.width;
  const top = pageHeight - box.y;
  const bottom = pageHeight - box.y - box.height;
  const tick = CUT_TICK_PT;
  const corners = [
    { x: left, y: top, dx: -1, dy: 1 },
    { x: right, y: top, dx: 1, dy: 1 },
    { x: left, y: bottom, dx: -1, dy: -1 },
    { x: right, y: bottom, dx: 1, dy: -1 },
  ];
  for (const corner of corners) {
    page.drawLine({
      start: { x: corner.x, y: corner.y },
      end: { x: corner.x + corner.dx * tick, y: corner.y },
      thickness: 0.6,
      color: CUT_COLOR,
    });
    page.drawLine({
      start: { x: corner.x, y: corner.y },
      end: { x: corner.x, y: corner.y + corner.dy * tick },
      thickness: 0.6,
      color: CUT_COLOR,
    });
  }
}

/** Build a PDF. Each card is stamped at a fixed point size. */
export async function buildPrintPdf(input: PrintPdfInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const prefs = pdf.catalog.getOrCreateViewerPreferences();
  prefs.setPrintScaling(PrintScaling.None);
  prefs.setPickTrayByPDFSize(true);
  if (input.flip === "long") prefs.setDuplex(Duplex.DuplexFlipLongEdge);
  if (input.flip === "short") prefs.setDuplex(Duplex.DuplexFlipShortEdge);

  const pageSize = pageSizePt(input.paper);
  for (const sheet of input.sheets) {
    const page = pdf.addPage([pageSize.width, pageSize.height]);
    for (const card of sheet.cards) {
      const box = shiftedBox(
        slotBoxPt(input.grid, input.card, card.slot),
        sheet.face,
        input.backOffsetMm,
      );
      const image = await pdf.embedPng(card.png);
      page.drawImage(image, {
        x: box.x,
        y: pageSize.height - box.y - box.height,
        width: box.width,
        height: box.height,
      });
      if (input.cutMarks) drawCutMarks(page, box, pageSize.height);
    }
  }
  return pdf.save();
}

export function pdfBlob(bytes: Uint8Array): Blob {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return new Blob([copy], { type: "application/pdf" });
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

/** Wait until split cards stop changing the sheet. */
export async function waitForPrintCards(root: HTMLElement): Promise<void> {
  let previous = "";
  let stable = 0;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await nextFrame();
    const signature = [...root.querySelectorAll("[data-print-page]")]
      .map((page) => page.querySelectorAll(".spell-card").length)
      .join(",");
    if (signature.length > 0 && signature === previous) {
      stable += 1;
      if (stable >= 2) return;
    } else {
      stable = 0;
      previous = signature;
    }
  }
}

/** Capture each card in slot order. Empty slots stay empty. */
export async function capturePrintSheets(root: HTMLElement): Promise<PrintSheetImages[]> {
  const sheets: PrintSheetImages[] = [];
  for (const page of root.querySelectorAll<HTMLElement>("[data-print-page]")) {
    const cards: PrintCardImage[] = [];
    const face = page.dataset.face === "back" ? "back" : "front";
    const slots = [...page.querySelectorAll<HTMLElement>(".spell-print-slot")];
    for (let slot = 0; slot < slots.length; slot += 1) {
      const card = slots[slot]?.querySelector<HTMLElement>(".spell-card");
      if (!card) continue;
      const blob = await captureNodePng(card);
      cards.push({ slot, png: new Uint8Array(await blob.arrayBuffer()) });
    }
    sheets.push({ face, cards });
  }
  return sheets;
}

/** Open the print dialog on the PDF. Return false when the frame cannot print. */
export function printPdfInFrame(blob: Blob): Promise<boolean> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.style.position = "fixed";
    frame.style.right = "0";
    frame.style.bottom = "0";
    frame.style.width = "0";
    frame.style.height = "0";
    frame.style.border = "0";
    frame.src = url;
    let settled = false;
    let timer = 0;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (!ok) {
        URL.revokeObjectURL(url);
        frame.remove();
      }
      resolve(ok);
    };
    timer = window.setTimeout(() => finish(false), 4000);
    frame.addEventListener("error", () => finish(false));
    frame.addEventListener("load", () => {
      const win = frame.contentWindow;
      if (!win) {
        finish(false);
        return;
      }
      win.addEventListener("afterprint", () => {
        URL.revokeObjectURL(url);
        frame.remove();
      });
      try {
        win.focus();
        win.print();
        finish(true);
      } catch {
        finish(false);
      }
    });
    document.body.append(frame);
  });
}
