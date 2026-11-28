import { splitHtmlBlocks } from "@/lib/spells/html";
import type { Spell } from "@/lib/spells/types";

export type SpellSlice = {
  bodyHtml: string;
  higherHtml: string;
};

function splitOversized(block: string, fits: (html: string) => boolean): string[] {
  const text = block
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return [];
  const words = text.split(" ");
  const pages: string[] = [];
  let current: string[] = [];
  for (const word of words) {
    const next = [...current, word];
    const html = `<p>${next.join(" ")}</p>`;
    if (fits(html) || current.length === 0) {
      current = next;
      continue;
    }
    pages.push(`<p>${current.join(" ")}</p>`);
    current = [word];
  }
  if (current.length > 0) pages.push(`<p>${current.join(" ")}</p>`);
  return pages;
}

/** Split a long spell into body slices. `fits` is measured against the card body box. */
export function sliceSpell(
  spell: Spell,
  fits: (html: string) => boolean,
  split: boolean,
): SpellSlice[] {
  const higher = spell.atHigherLevels;
  if (!split) {
    return [{ bodyHtml: spell.description, higherHtml: higher }];
  }

  const blocks = splitHtmlBlocks(spell.description);
  const slices: string[][] = [];
  let current: string[] = [];

  const commit = () => {
    if (current.length === 0) return;
    slices.push(current);
    current = [];
  };

  for (const block of blocks) {
    const candidate = [...current, block].join("");
    if (fits(candidate) || (current.length === 0 && fits(block))) {
      if (current.length === 0 && !fits(block)) {
        for (const piece of splitOversized(block, fits)) {
          slices.push([piece]);
        }
        continue;
      }
      current.push(block);
      continue;
    }
    commit();
    if (fits(block)) {
      current = [block];
    } else {
      for (const piece of splitOversized(block, fits)) {
        slices.push([piece]);
      }
    }
  }
  commit();

  if (slices.length === 0) {
    return [{ bodyHtml: "", higherHtml: higher }];
  }

  return slices.map((parts, index) => ({
    bodyHtml: parts.join(""),
    higherHtml: index === slices.length - 1 ? higher : "",
  }));
}
