import { Duplex, PDFDocument, PrintScaling, rgb, StandardFonts } from "pdf-lib";

import { BACK_OFFSET_LIMIT_MM, pageSizePt } from "@/lib/cards/print";

const POINTS_PER_MM = 72 / 25.4;
const INK = rgb(0.12, 0.12, 0.12);

type CalibrationInput = {
  paper: { widthIn: number; heightIn: number };
  flip: "long" | "short";
};

/**
 * Two-page sheet that measures how far a printer moves the second side.
 * Page 1 is a cross. Page 2 is a pair of rulers in millimetres.
 * The file has no words. The Back offset control shows the steps.
 */
export async function buildCalibrationPdf(input: CalibrationInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const prefs = pdf.catalog.getOrCreateViewerPreferences();
  prefs.setPrintScaling(PrintScaling.None);
  prefs.setPickTrayByPDFSize(true);
  prefs.setDuplex(input.flip === "long" ? Duplex.DuplexFlipLongEdge : Duplex.DuplexFlipShortEdge);

  const pageSize = pageSizePt(input.paper);
  const centerX = pageSize.width / 2;
  const centerY = pageSize.height / 2;
  const font = await pdf.embedFont(StandardFonts.Helvetica);

  const front = pdf.addPage([pageSize.width, pageSize.height]);
  front.drawLine({
    start: { x: 0, y: centerY },
    end: { x: pageSize.width, y: centerY },
    thickness: 2,
    color: INK,
  });
  front.drawLine({
    start: { x: centerX, y: 0 },
    end: { x: centerX, y: pageSize.height },
    thickness: 2,
    color: INK,
  });

  const back = pdf.addPage([pageSize.width, pageSize.height]);
  const span = BACK_OFFSET_LIMIT_MM * POINTS_PER_MM;
  back.drawLine({
    start: { x: centerX - span, y: centerY },
    end: { x: centerX + span, y: centerY },
    thickness: 0.8,
    color: INK,
  });
  back.drawLine({
    start: { x: centerX, y: centerY + span },
    end: { x: centerX, y: centerY - span },
    thickness: 0.8,
    color: INK,
  });

  for (let mm = -BACK_OFFSET_LIMIT_MM; mm <= BACK_OFFSET_LIMIT_MM; mm += 1) {
    const major = mm % 5 === 0;
    const tick = major ? 8 : 4;
    const x = centerX + mm * POINTS_PER_MM;
    back.drawLine({
      start: { x, y: centerY - tick / 2 },
      end: { x, y: centerY + tick / 2 },
      thickness: 0.5,
      color: INK,
    });
    const y = centerY - mm * POINTS_PER_MM;
    back.drawLine({
      start: { x: centerX - tick / 2, y },
      end: { x: centerX + tick / 2, y },
      thickness: 0.5,
      color: INK,
    });
    if (!major || mm === 0) continue;
    const label = String(mm);
    const labelWidth = font.widthOfTextAtSize(label, 8);
    back.drawText(label, {
      x: x - labelWidth / 2,
      y: centerY + tick / 2 + 2,
      size: 8,
      font,
      color: INK,
    });
    back.drawText(label, {
      x: centerX + tick / 2 + 2,
      y: y - 3,
      size: 8,
      font,
      color: INK,
    });
  }

  back.drawText("0", {
    x: centerX + 4,
    y: centerY + 4,
    size: 8,
    font,
    color: INK,
  });

  return pdf.save();
}
