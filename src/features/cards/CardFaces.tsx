import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import {
  CARD_FONT_STACK,
  CARD_SIZES,
  metricsFor,
  type CardFontId,
  type CardSizeId,
  type FontMetrics,
  type FontSizeId,
  type OverflowMode,
  type SizeOverrides,
} from "@/lib/cards/appearance";
import { sliceHtml, type CardSlice } from "@/lib/cards/slice";

import "./cards.css";

type MeasuredAppearance = {
  size: CardSizeId;
  font: CardFontId;
  fontSize: FontSizeId;
  customType: FontMetrics;
  overflow: OverflowMode;
  layout: SizeOverrides;
};

type CardFacesProps = {
  bodyHtml: string;
  extraHtml: string;
  appearance: MeasuredAppearance;
  children: (slices: CardSlice[]) => ReactNode;
};

export function CardFaces({ bodyHtml, extraHtml, appearance, children }: CardFacesProps) {
  const probeRef = useRef<HTMLDivElement>(null);
  const [slices, setSlices] = useState<CardSlice[]>([{ bodyHtml, extraHtml }]);
  const size = CARD_SIZES[appearance.size];
  const metrics = metricsFor(appearance);

  useLayoutEffect(() => {
    const probe = probeRef.current;
    if (!probe) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled || probe.clientHeight < 1) return;
      const next = sliceHtml(
        bodyHtml,
        extraHtml,
        (html) => {
          probe.innerHTML = html;
          return probe.scrollHeight <= probe.clientHeight + 1;
        },
        appearance.overflow === "split",
      );
      setSlices(next.length > 0 ? next : [{ bodyHtml: "", extraHtml: "" }]);
    };
    measure();
    if ("fonts" in document) void document.fonts.ready.then(measure);
    return () => {
      cancelled = true;
    };
  }, [appearance, bodyHtml, extraHtml]);

  return (
    <>
      <div
        ref={probeRef}
        aria-hidden
        className="spell-copy spell-measure pointer-events-none absolute -left-[10000px] overflow-hidden"
        style={{
          width: `calc(${size.widthIn}in - 0.16in)`,
          height: `calc(${size.heightIn}in - 1.2in)`,
          fontSize: `${metrics.bodyPt}pt`,
          lineHeight: metrics.lineHeight,
          fontFamily: CARD_FONT_STACK[appearance.font] ?? CARD_FONT_STACK.serif,
        }}
      />
      {children(slices)}
    </>
  );
}
