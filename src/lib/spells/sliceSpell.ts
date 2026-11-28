import { sliceHtml, type CardSlice } from "@/lib/cards/slice";
import type { Spell } from "@/lib/spells/types";

export type SpellSlice = {
  bodyHtml: string;
  higherHtml: string;
};

/** Split a long spell into body slices. `fits` is measured against the card body box. */
export function sliceSpell(
  spell: Spell,
  fits: (html: string) => boolean,
  split: boolean,
): SpellSlice[] {
  return sliceHtml(spell.description, spell.atHigherLevels, fits, split).map(
    (slice: CardSlice) => ({
      bodyHtml: slice.bodyHtml,
      higherHtml: slice.extraHtml,
    }),
  );
}
