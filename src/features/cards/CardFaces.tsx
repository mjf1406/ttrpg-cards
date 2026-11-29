import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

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
import { scrollDescriptionChromeIn, scrollFooterRows } from "@/lib/spells/scrollPrice";

import "./cards.css";

type MeasuredAppearance = {
  size: CardSizeId;
  font: CardFontId;
  fontSize: FontSizeId;
  customType: FontMetrics;
  overflow: OverflowMode;
  layout: SizeOverrides;
};

function scrollRows(appearance: MeasuredAppearance): number {
  if (!("cardFace" in appearance) || appearance.cardFace !== "scroll") return 0;
  return "scrollPrice" in appearance && appearance.scrollPrice === "homebrew"
    ? scrollFooterRows("homebrew")
    : scrollFooterRows("raw");
}

function shows(appearance: MeasuredAppearance, flag: "showStats" | "showHigher"): boolean {
  const layout = appearance.layout as { showStats?: boolean; showHigher?: boolean };
  return layout[flag] !== false;
}

function measureHigherIn(probe: HTMLDivElement, extraHtml: string, higherPt: number): number {
  const previousClass = probe.className;
  const previousSize = probe.style.fontSize;
  const previousHeight = probe.style.height;
  probe.className = "spell-higher spell-measure";
  probe.style.fontSize = `${higherPt}pt`;
  probe.style.height = "auto";
  probe.innerHTML = `<p class="spell-higher-label">Higher</p><div>${extraHtml}</div>`;
  const heightIn = probe.scrollHeight / 96;
  probe.className = previousClass;
  probe.style.fontSize = previousSize;
  probe.style.height = previousHeight;
  probe.innerHTML = "";
  return heightIn;
}

type MeasureTiming = "layout" | "paint";

type CardFacesProps = {
  bodyHtml: string;
  extraHtml: string;
  appearance: MeasuredAppearance;
  children: (slices: CardSlice[]) => ReactNode;
  /** Called after a real measure. The first placeholder slices are not reported. */
  onMeasured?: (slices: CardSlice[]) => void;
  /**
   * `layout` measures before paint. Print and export use that path.
   * `paint` measures after the first paint so a large deck can appear first.
   */
  measureTiming?: MeasureTiming;
};

function bindMeasure(
  probe: HTMLDivElement,
  input: {
    bodyHtml: string;
    extraHtml: string;
    appearance: MeasuredAppearance;
    metrics: ReturnType<typeof metricsFor>;
    rows: number;
    heightIn: number;
  },
  onReady: (slices: CardSlice[]) => void,
) {
  let cancelled = false;
  const measure = () => {
    if (cancelled) return;
    const { bodyHtml, extraHtml, appearance, metrics, rows, heightIn } = input;
    const higherIn =
      rows > 0 && extraHtml && shows(appearance, "showHigher")
        ? measureHigherIn(probe, extraHtml, metrics.higherPt)
        : 0;
    const reserve =
      rows > 0
        ? Math.min(
            scrollDescriptionChromeIn(metrics, rows, higherIn, shows(appearance, "showStats")),
            heightIn - 0.4,
          )
        : 1.2;
    probe.style.height = `calc(${heightIn}in - ${reserve}in)`;
    if (probe.clientHeight < 1) return;
    const next = sliceHtml(
      bodyHtml,
      extraHtml,
      (html) => {
        probe.innerHTML = html;
        return probe.scrollHeight <= probe.clientHeight + 1;
      },
      appearance.overflow === "split",
    );
    const resolved = next.length > 0 ? next : [{ bodyHtml: "", extraHtml: "" }];
    onReady(resolved);
  };
  measure();
  if ("fonts" in document) void document.fonts.ready.then(measure);
  return () => {
    cancelled = true;
  };
}

export function CardFaces({
  bodyHtml,
  extraHtml,
  appearance,
  children,
  onMeasured,
  measureTiming = "layout",
}: CardFacesProps) {
  const probeRef = useRef<HTMLDivElement>(null);
  const onMeasuredRef = useRef(onMeasured);
  onMeasuredRef.current = onMeasured;
  const [slices, setSlices] = useState<CardSlice[]>([{ bodyHtml, extraHtml }]);
  const size = CARD_SIZES[appearance.size];
  const metrics = useMemo(() => metricsFor(appearance), [appearance]);
  const rows = scrollRows(appearance);

  const report = (resolved: CardSlice[]) => {
    setSlices(resolved);
    onMeasuredRef.current?.(resolved);
  };

  useLayoutEffect(() => {
    const probe = probeRef.current;
    if (measureTiming !== "layout" || !probe) return;
    return bindMeasure(
      probe,
      { bodyHtml, extraHtml, appearance, metrics, rows, heightIn: size.heightIn },
      report,
    );
  }, [appearance, bodyHtml, extraHtml, measureTiming, metrics, rows, size.heightIn]);

  useEffect(() => {
    const probe = probeRef.current;
    if (measureTiming !== "paint" || !probe) return;
    return bindMeasure(
      probe,
      { bodyHtml, extraHtml, appearance, metrics, rows, heightIn: size.heightIn },
      report,
    );
  }, [appearance, bodyHtml, extraHtml, measureTiming, metrics, rows, size.heightIn]);

  return (
    <>
      <div
        ref={probeRef}
        aria-hidden
        className="spell-copy spell-measure pointer-events-none absolute -left-[10000px] overflow-hidden"
        style={{
          width: `calc(${size.widthIn}in - 0.16in)`,
          height: `calc(${size.heightIn}in - ${rows > 0 ? scrollDescriptionChromeIn(metrics, rows, 0, shows(appearance, "showStats")) : 1.2}in)`,
          fontSize: `${metrics.bodyPt}pt`,
          lineHeight: metrics.lineHeight,
          fontFamily: CARD_FONT_STACK[appearance.font] ?? CARD_FONT_STACK.serif,
        }}
      />
      {children(slices)}
    </>
  );
}
