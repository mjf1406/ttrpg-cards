import type { ReactNode } from "react";

import { CardFaces } from "@/features/cards/CardFaces";
import type { CardAppearance } from "@/lib/spells/appearance";
import type { SpellSlice } from "@/lib/spells/sliceSpell";
import type { Spell } from "@/lib/spells/types";

type SpellFacesProps = {
  spell: Spell;
  appearance: CardAppearance;
  children: (slices: SpellSlice[]) => ReactNode;
};

export function SpellFaces({ spell, appearance, children }: SpellFacesProps) {
  return (
    <CardFaces
      bodyHtml={spell.description}
      extraHtml={spell.atHigherLevels}
      appearance={appearance}
    >
      {(slices) =>
        children(slices.map((slice) => ({ bodyHtml: slice.bodyHtml, higherHtml: slice.extraHtml })))
      }
    </CardFaces>
  );
}
