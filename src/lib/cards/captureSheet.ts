import { domToBlob } from "modern-screenshot";

import { EXPORT_SCALE } from "@/lib/cards/exportFiles";

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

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
    return await domToBlob(clone, {
      scale: EXPORT_SCALE,
      type: "image/png",
      font: { preferredFormat: "woff2" },
      onCloneEachNode: (cloned) => {
        if (!(cloned instanceof HTMLElement)) return;
        if (
          !cloned.classList.contains("spell-back-name") &&
          !cloned.classList.contains("spell-back-line")
        ) {
          return;
        }
        cloned.style.removeProperty("width");
        cloned.style.removeProperty("height");
      },
    });
  } finally {
    host.remove();
  }
}
