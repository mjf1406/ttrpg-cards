import {
  AArrowDownIcon,
  AArrowUpIcon,
  BlendIcon,
  ContrastIcon,
  DropletIcon,
  FilesIcon,
  PaletteIcon,
  RatioIcon,
  RectangleHorizontalIcon,
  RectangleVerticalIcon,
  ScissorsIcon,
  SlidersHorizontalIcon,
  TypeIcon,
} from "lucide-react";

import {
  CARD_FONT_STACK,
  CARD_SIZES,
  type CardFontId,
  type CardSizeId,
} from "@/lib/cards/appearance";
import { paperBox, type PaperId, type PaperOrientationChoice } from "@/lib/cards/print";

const BOX = 14;

function ShapeIcon({ widthIn, heightIn }: { widthIn: number; heightIn: number }) {
  const scale = BOX / Math.max(widthIn, heightIn);
  const width = Math.max(3, widthIn * scale);
  const height = Math.max(3, heightIn * scale);
  return (
    <svg viewBox={`0 0 ${BOX} ${BOX}`} className="size-3.5" aria-hidden>
      <rect
        x={(BOX - width) / 2}
        y={(BOX - height) / 2}
        width={width}
        height={height}
        rx={0.75}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.25}
      />
    </svg>
  );
}

export function CardShapeIcon({ id }: { id: CardSizeId }) {
  const spec = CARD_SIZES[id];
  return <ShapeIcon widthIn={spec.widthIn} heightIn={spec.heightIn} />;
}

export function PaperShapeIcon({ id }: { id: PaperId }) {
  const spec = paperBox(id, "portrait");
  return <ShapeIcon widthIn={spec.widthIn} heightIn={spec.heightIn} />;
}

export function FontGlyphIcon({ font }: { font: CardFontId }) {
  return (
    <span
      aria-hidden
      className="inline-flex w-3.5 items-center justify-center text-[10px] leading-none font-medium"
      style={{ fontFamily: CARD_FONT_STACK[font] }}
    >
      Aa
    </span>
  );
}

export function FontSizeIcon({ id }: { id: string }) {
  if (id === "small") return <AArrowDownIcon />;
  if (id === "large") return <AArrowUpIcon />;
  if (id === "custom") return <SlidersHorizontalIcon />;
  return <TypeIcon />;
}

export function OverflowModeIcon({ id }: { id: string }) {
  if (id === "split") return <FilesIcon />;
  return <ScissorsIcon />;
}

export function ColorModeIcon({ mode }: { mode: string }) {
  if (mode === "mono") return <DropletIcon />;
  if (mode === "greyscale") return <BlendIcon />;
  if (mode === "bw") return <ContrastIcon />;
  return <PaletteIcon />;
}

export function OrientationIcon({ orientation }: { orientation: PaperOrientationChoice }) {
  if (orientation === "landscape") return <RectangleHorizontalIcon />;
  if (orientation === "auto") return <RatioIcon />;
  return <RectangleVerticalIcon />;
}
