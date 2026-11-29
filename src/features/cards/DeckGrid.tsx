import { useVirtualizer } from "@tanstack/react-virtual";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";

import { CardFaces } from "@/features/cards/CardFaces";
import { CARD_SIZES, type SharedAppearance } from "@/lib/cards/appearance";
import {
  CARD_PX_PER_IN,
  cardMeasureKey,
  columnCount,
  DECK_GRID_GAP_PX,
  expandDeckSlots,
  readSliceSession,
  sameCardSlices,
  sliceContentId,
  writeSliceSession,
} from "@/lib/cards/deckSlots";
import type { CardSlice } from "@/lib/cards/slice";

export type DeckGridHandle = {
  scrollToKey: (key: string) => void;
};

type DeckGridProps<T, A extends SharedAppearance> = {
  ref?: Ref<DeckGridHandle>;
  items: readonly T[];
  focusKey: string | null;
  appearance: A;
  previewFace: "front" | "back";
  keyOf: (item: T) => string;
  htmlFor: (item: T) => { bodyHtml: string; extraHtml: string };
  renderCard: (props: {
    item: T;
    appearance: A;
    bodyHtml: string;
    extraHtml: string;
    part: number;
    parts: number;
    face: "front" | "back";
  }) => ReactNode;
};

export function DeckGrid<T, A extends SharedAppearance>({
  ref,
  items,
  focusKey,
  appearance,
  previewFace,
  keyOf,
  htmlFor,
  renderCard,
}: DeckGridProps<T, A>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [paneWidth, setPaneWidth] = useState(0);
  const [slicesById, setSlicesById] = useState<Map<string, CardSlice[]>>(() => new Map());
  const measureKey = cardMeasureKey(appearance);
  const [cachedMeasureKey, setCachedMeasureKey] = useState(measureKey);
  if (measureKey !== cachedMeasureKey) {
    setCachedMeasureKey(measureKey);
    setSlicesById(new Map());
  }
  const card = CARD_SIZES[appearance.size];
  const cardWidthPx = card.widthIn * CARD_PX_PER_IN;
  const rowPx = card.heightIn * CARD_PX_PER_IN + DECK_GRID_GAP_PX;
  const columns = columnCount(paneWidth, cardWidthPx, DECK_GRID_GAP_PX);

  const onMeasured = useCallback(
    (key: string, html: { bodyHtml: string; extraHtml: string }, slices: CardSlice[]) => {
      const id = sliceContentId(measureKey, key, html.bodyHtml, html.extraHtml);
      writeSliceSession(id, slices);
      setSlicesById((current) => {
        if (sameCardSlices(current.get(id), slices)) return current;
        const next = new Map(current);
        next.set(id, slices);
        return next;
      });
    },
    [measureKey],
  );

  const storedSlices = useCallback(
    (key: string, html: { bodyHtml: string; extraHtml: string }) => {
      const id = sliceContentId(measureKey, key, html.bodyHtml, html.extraHtml);
      return slicesById.get(id) ?? readSliceSession(id);
    },
    [measureKey, slicesById],
  );

  const itemKeys = useMemo(() => items.map((item) => keyOf(item)), [items, keyOf]);
  const byKey = useMemo(() => {
    const map = new Map<string, T>();
    for (const item of items) map.set(keyOf(item), item);
    return map;
  }, [items, keyOf]);

  const slots = useMemo(() => {
    const partsByKey = new Map<string, number>();
    for (const item of items) {
      const key = keyOf(item);
      const slices = storedSlices(key, htmlFor(item));
      if (slices) partsByKey.set(key, slices.length);
    }
    return expandDeckSlots(itemKeys, partsByKey);
  }, [htmlFor, itemKeys, items, keyOf, storedSlices]);

  const rowCount = paneWidth > 0 ? Math.ceil(slots.length / columns) : 0;
  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowPx,
    overscan: 2,
  });
  const sizedRowPx = useRef(rowPx);
  useLayoutEffect(() => {
    if (sizedRowPx.current === rowPx) return;
    sizedRowPx.current = rowPx;
    virtualizer.measure();
  }, [rowPx, virtualizer]);

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const apply = () => {
      const next = element.clientWidth;
      setPaneWidth((current) => (current === next ? current : next));
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const scrollToKey = useCallback(
    (key: string) => {
      const index = slots.findIndex((slot) => slot.key === key && slot.part === 0);
      if (index < 0 || columns < 1) return;
      virtualizer.scrollToIndex(Math.floor(index / columns), { align: "auto" });
    },
    [columns, slots, virtualizer],
  );

  const handleRef = useRef(scrollToKey);
  handleRef.current = scrollToKey;
  useLayoutEffect(() => {
    if (!ref) return;
    const handle = { scrollToKey: (key: string) => handleRef.current(key) };
    if (typeof ref === "function") ref(handle);
    else ref.current = handle;
    return () => {
      if (typeof ref === "function") ref(null);
    };
  }, [ref]);

  const scrolledFocus = useRef<string | null>(null);
  useEffect(() => {
    if (!focusKey || paneWidth === 0 || focusKey === scrolledFocus.current) return;
    scrolledFocus.current = focusKey;
    scrollToKey(focusKey);
  }, [focusKey, paneWidth, scrollToKey]);

  const virtualRows = virtualizer.getVirtualItems();
  const visibleKeys: string[] = [];
  const seenKeys = new Set<string>();
  for (const row of virtualRows) {
    const start = row.index * columns;
    for (let offset = 0; offset < columns; offset++) {
      const slot = slots[start + offset];
      if (!slot || seenKeys.has(slot.key)) continue;
      seenKeys.add(slot.key);
      const item = byKey.get(slot.key);
      if (!item || !storedSlices(slot.key, htmlFor(item))) visibleKeys.push(slot.key);
    }
  }

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto">
      {visibleKeys.map((key) => {
        const item = byKey.get(key);
        if (!item) return null;
        const html = htmlFor(item);
        return (
          <CardFaces
            key={sliceContentId(measureKey, key, html.bodyHtml, html.extraHtml)}
            bodyHtml={html.bodyHtml}
            extraHtml={html.extraHtml}
            appearance={appearance}
            measureTiming="paint"
            onMeasured={(slices) => onMeasured(key, html, slices)}
          >
            {() => null}
          </CardFaces>
        );
      })}
      <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
        {virtualRows.map((row) => {
          const start = row.index * columns;
          return (
            <div
              key={row.key}
              className="absolute top-0 left-0 flex items-start gap-4"
              style={{ transform: `translateY(${row.start}px)` }}
            >
              {Array.from({ length: columns }, (_, offset) => {
                const slot = slots[start + offset];
                if (!slot) return null;
                const item = byKey.get(slot.key);
                if (!item) return null;
                const html = htmlFor(item);
                const slices = storedSlices(slot.key, html) ?? [
                  { bodyHtml: html.bodyHtml, extraHtml: html.extraHtml },
                ];
                const slice = slices[slot.part] ?? slices[0];
                if (!slice) return null;
                return (
                  <div
                    key={`${slot.key}-${slot.part}`}
                    id={slot.part === 0 ? `deck-card-${slot.itemIndex}` : undefined}
                    className={
                      focusKey === slot.key ? "shrink-0 rounded-lg ring-2 ring-primary" : "shrink-0"
                    }
                  >
                    {renderCard({
                      item,
                      appearance,
                      bodyHtml: previewFace === "back" ? "" : slice.bodyHtml,
                      extraHtml: previewFace === "back" ? "" : slice.extraHtml,
                      part: slot.part + 1,
                      parts: slot.parts,
                      face: previewFace,
                    })}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
