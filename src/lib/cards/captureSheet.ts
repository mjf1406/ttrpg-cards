import { createContext, domToBlob, type Options } from "modern-screenshot";

import { EXPORT_SCALE } from "@/lib/cards/exportFiles";

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

const BACK_TEXT_CLASSES = ["spell-back-name", "spell-back-line"] as const;
const BACK_TEXT_SIZE_PROPS = ["width", "height", "inline-size", "block-size"] as const;

/**
 * Drop the measured box on back text.
 * The capture copies that box as inline-size, so a long name stays one line
 * and paints over the line under it.
 */
export function releaseBackTextSize(node: Node): void {
  const HtmlElement = globalThis.HTMLElement;
  if (!HtmlElement || !(node instanceof HtmlElement)) return;
  if (!BACK_TEXT_CLASSES.some((name) => node.classList.contains(name))) return;
  for (const name of BACK_TEXT_SIZE_PROPS) node.style.removeProperty(name);
}

const CAPTURE_OPTIONS = {
  scale: EXPORT_SCALE,
  type: "image/png",
  font: { preferredFormat: "woff2" },
  // Each later draw waits about this long. Chrome otherwise draws once.
  drawImageInterval: 50,
  onCloneEachNode: releaseBackTextSize,
} satisfies Options;

/** Extra draws after the first. The first draw can miss a font that is still decoding. */
const CAPTURE_REDRAWS = 3;

/** Copy a node out of the hidden print sheet and return a 300 dpi PNG. */
export async function captureNodePng(node: HTMLElement): Promise<Blob> {
  if ("fonts" in document) await document.fonts.ready;
  const host = document.createElement("div");
  host.className = "export-capture-host no-print";
  const clone = node.cloneNode(true) as HTMLElement;
  host.append(clone);
  document.body.append(host);
  try {
    await nextFrame();
    await nextFrame();
    const box = clone.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) {
      throw new Error("Export node has no size");
    }
    // One extra pixel stops the capture from wrapping the last glyph.
    clone.style.width = `${Math.ceil(box.width) + 1}px`;
    for (const copy of clone.querySelectorAll<HTMLElement>(".spell-copy")) {
      copy.style.overflow = "visible";
    }
    const context = await createContext(clone, { ...CAPTURE_OPTIONS, autoDestruct: true });
    // createContext resets this count. Set it after, or Chrome draws only once.
    context.drawImageCount = CAPTURE_REDRAWS;
    return await domToBlob(context);
  } finally {
    host.remove();
  }
}
