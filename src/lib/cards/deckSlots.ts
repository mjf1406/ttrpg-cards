import type { CardSlice } from "@/lib/cards/slice";
import type { SharedAppearance } from "@/lib/cards/appearance";

/** CSS pixels in one inch. Card measure code uses the same scale. */
export const CARD_PX_PER_IN = 96;

/** Tailwind `gap-4` at the default root font size. */
export const DECK_GRID_GAP_PX = 16;

export type DeckSlot = {
  key: string;
  itemIndex: number;
  part: number;
  parts: number;
};

export function sameCardSlices(
  left: readonly CardSlice[] | undefined,
  right: readonly CardSlice[],
): boolean {
  if (!left || left.length !== right.length) return false;
  return left.every(
    (item, index) =>
      item.bodyHtml === right[index]?.bodyHtml && item.extraHtml === right[index]?.extraHtml,
  );
}

/** Fields that change how card text splits. Color and back settings do not. */
export function cardMeasureKey(
  appearance: SharedAppearance & { cardFace?: string; scrollPrice?: string },
): string {
  return JSON.stringify([
    appearance.size,
    appearance.font,
    appearance.fontSize,
    appearance.customType,
    appearance.overflow,
    appearance.layout,
    appearance.cardFace ?? "",
    appearance.scrollPrice ?? "",
  ]);
}

export function sliceCacheId(measureKey: string, cardKey: string): string {
  return `${measureKey}\0${cardKey}`;
}

/** Session key for a measured card. Text is part of the key, so an edit measures again. */
export function sliceContentId(
  measureKey: string,
  cardKey: string,
  bodyHtml: string,
  extraHtml: string,
): string {
  return `${measureKey}\0${cardKey}\0${textHash(bodyHtml)}\0${textHash(extraHtml)}`;
}

const sliceSession = new Map<string, CardSlice[]>();

export function readSliceSession(id: string): CardSlice[] | undefined {
  return sliceSession.get(id);
}

export function writeSliceSession(id: string, slices: readonly CardSlice[]): void {
  sliceSession.set(id, [...slices]);
}

function textHash(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `${value.length}:${(hash >>> 0).toString(36)}`;
}

export function expandDeckSlots(
  keys: readonly string[],
  partsByKey: ReadonlyMap<string, number>,
): DeckSlot[] {
  const slots: DeckSlot[] = [];
  for (let itemIndex = 0; itemIndex < keys.length; itemIndex++) {
    const key = keys[itemIndex];
    if (!key) continue;
    const parts = Math.max(1, partsByKey.get(key) ?? 1);
    for (let part = 0; part < parts; part++) {
      slots.push({ key, itemIndex, part, parts });
    }
  }
  return slots;
}

export function columnCount(paneWidthPx: number, cardWidthPx: number, gapPx: number): number {
  if (paneWidthPx <= 0 || cardWidthPx <= 0) return 1;
  return Math.max(1, Math.floor((paneWidthPx + gapPx) / (cardWidthPx + gapPx)));
}
