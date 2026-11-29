import { describe, expect, test } from "vite-plus/test";

import { defaultSharedAppearance } from "@/lib/cards/appearance";

import {
  cardMeasureKey,
  columnCount,
  DECK_GRID_GAP_PX,
  expandDeckSlots,
  readSliceSession,
  sameCardSlices,
  sliceCacheId,
  sliceContentId,
  writeSliceSession,
} from "./deckSlots";

describe("deck slots", () => {
  test("each card starts as one slot", () => {
    const slots = expandDeckSlots(["a", "b"], new Map());
    expect(slots).toEqual([
      { key: "a", itemIndex: 0, part: 0, parts: 1 },
      { key: "b", itemIndex: 1, part: 0, parts: 1 },
    ]);
  });

  test("a split card adds one slot per face", () => {
    const slots = expandDeckSlots(["a", "b"], new Map([["a", 3]]));
    expect(slots.map((slot) => [slot.key, slot.part, slot.parts])).toEqual([
      ["a", 0, 3],
      ["a", 1, 3],
      ["a", 2, 3],
      ["b", 0, 1],
    ]);
  });

  test("column count follows the pane width", () => {
    expect(columnCount(0, 240, DECK_GRID_GAP_PX)).toBe(1);
    expect(columnCount(200, 240, DECK_GRID_GAP_PX)).toBe(1);
    expect(columnCount(496, 240, DECK_GRID_GAP_PX)).toBe(2);
    expect(columnCount(800, 240, DECK_GRID_GAP_PX)).toBe(3);
  });

  test("measure key ignores color and changes with size", () => {
    const base = defaultSharedAppearance();
    const colored = { ...base, monoColor: "#ffffff" };
    expect(cardMeasureKey(colored)).toBe(cardMeasureKey(base));
    expect(cardMeasureKey({ ...base, size: "tarot" })).not.toBe(cardMeasureKey(base));
    expect(sliceCacheId(cardMeasureKey(base), "a")).not.toBe(
      sliceCacheId(cardMeasureKey(base), "b"),
    );
  });

  test("slice session keeps the measure for the same text", () => {
    const id = sliceContentId("measure", "fireball", "<p>Long</p>", "");
    const slices = [{ bodyHtml: "<p>Long</p>", extraHtml: "" }];
    writeSliceSession(id, slices);
    expect(readSliceSession(id)).toEqual(slices);
    expect(sliceContentId("measure", "fireball", "<p>Short</p>", "")).not.toBe(id);
    expect(
      readSliceSession(sliceContentId("measure", "fireball", "<p>Short</p>", "")),
    ).toBeUndefined();
  });

  test("slice compare uses the text, not the array", () => {
    const slice = { bodyHtml: "<p>A</p>", extraHtml: "" };
    expect(sameCardSlices([{ ...slice }], [slice])).toBe(true);
    expect(sameCardSlices([{ ...slice }], [{ ...slice, extraHtml: "<p>B</p>" }])).toBe(false);
    expect(sameCardSlices(undefined, [slice])).toBe(false);
  });
});
