import { zip, type AsyncZippable } from "fflate";

export const EXPORT_DPI = 300;

const CSS_DPI = 96;

/** One CSS inch becomes this many image pixels. */
export const EXPORT_SCALE = EXPORT_DPI / CSS_DPI;

export type ExportFace = "front" | "back";

export type ExportKind = "pages" | "cards";

function foldLatinMark(char: string): string {
  const base = char.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  if (base.length === 1 && base.toLowerCase() !== char.toLowerCase()) return base;
  return char;
}

export function slugCardName(name: string): string {
  const slug = Array.from(name)
    .map(foldLatinMark)
    .join("")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "card";
}

export function pageFileName(index: number, face: ExportFace): string {
  return `${String(index).padStart(2, "0")}-${face}.png`;
}

export function cardFileName(
  index: number,
  name: string,
  part: number,
  parts: number,
  face: ExportFace,
): string {
  const slug = slugCardName(name);
  const partBit = parts > 1 ? `-${part}` : "";
  return `${String(index).padStart(3, "0")}-${slug}${partBit}-${face}.png`;
}

export function pdfFileName(downloadName: string | undefined): string {
  const raw = (downloadName ?? "cards.json").replace(/\.json$/i, "");
  const stem = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${stem || "cards"}.pdf`;
}

export function zipFileName(downloadName: string | undefined, kind: ExportKind): string {
  const raw = (downloadName ?? "cards.json").replace(/\.json$/i, "");
  const stem = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${stem || "cards"}-${kind}.zip`;
}

/** PNG bytes are already compressed, so the zip stores them. */
export function zipPngs(
  files: ReadonlyArray<{ name: string; bytes: Uint8Array }>,
): Promise<Uint8Array> {
  const input: AsyncZippable = {};
  for (const file of files) input[file.name] = [file.bytes, { level: 0 }];
  return new Promise((resolve, reject) => {
    zip(input, (error, data) => {
      if (error || !data) {
        reject(error ?? new Error("Could not zip images"));
        return;
      }
      resolve(data);
    });
  });
}

export function zipBlob(bytes: Uint8Array): Blob {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return new Blob([copy], { type: "application/zip" });
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
