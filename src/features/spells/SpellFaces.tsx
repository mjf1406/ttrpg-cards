import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import {
  CARD_FONT_STACK,
  CARD_SIZES,
  metricsFor,
  type CardAppearance,
} from "@/lib/spells/appearance";
import { sliceSpell, type SpellSlice } from "@/lib/spells/sliceSpell";
import type { Spell } from "@/lib/spells/types";

type SpellFacesProps = {
  spell: Spell;
  appearance: CardAppearance;
  children: (slices: SpellSlice[]) => ReactNode;
};

export function SpellFaces({ spell, appearance, children }: SpellFacesProps) {
  const probeRef = useRef<HTMLDivElement>(null);
  const [slices, setSlices] = useState<SpellSlice[]>([
    { bodyHtml: spell.description, higherHtml: spell.atHigherLevels },
  ]);
  const size = CARD_SIZES[appearance.size];
  const metrics = metricsFor(appearance);

  useLayoutEffect(() => {
    const probe = probeRef.current;
    if (!probe) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled || probe.clientHeight < 1) return;
      const next = sliceSpell(
        spell,
        (html) => {
          probe.innerHTML = html;
          return probe.scrollHeight <= probe.clientHeight + 1;
        },
        appearance.overflow === "split",
      );
      setSlices(next.length > 0 ? next : [{ bodyHtml: "", higherHtml: "" }]);
    };
    measure();
    if ("fonts" in document) void document.fonts.ready.then(measure);
    return () => {
      cancelled = true;
    };
  }, [appearance, spell]);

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
