import { CARD_SIZES, type CardSizeId } from "@/lib/spells/appearance";

export function paginate<T>(items: readonly T[], perPage: number): T[][] {
  if (perPage <= 0) return [];
  const pages: T[][] = [];
  for (let index = 0; index < items.length; index += perPage) {
    pages.push(items.slice(index, index + perPage));
  }
  return pages;
}

/** Mirror a page so the back lines up after a long-edge or short-edge flip. */
export function mirrorPage<T>(
  items: readonly T[],
  cols: number,
  rows: number,
  flip: "long" | "short",
): Array<T | null> {
  const slots = cols * rows;
  const padded: Array<T | null> = [...items];
  while (padded.length < slots) padded.push(null);
  const grid: Array<Array<T | null>> = [];
  for (let row = 0; row < rows; row += 1) {
    grid.push(padded.slice(row * cols, (row + 1) * cols));
  }
  const mirrored = flip === "long" ? grid.map((row) => [...row].reverse()) : [...grid].reverse();
  return mirrored.flat();
}

export function cardsPerPage(size: CardSizeId): number {
  const spec = CARD_SIZES[size];
  return spec.cols * spec.rows;
}
