import { useEffect, useMemo, useRef, useState } from "react";

import { filterSpells, type SpellFilters } from "@/lib/spells/filter";
import { isSpellFilterResponse } from "@/lib/spells/spellFilter";
import { spellKey, type Spell } from "@/lib/spells/types";

const SEARCH_DEBOUNCE_MS = 250;

function spellsForKeys(spells: readonly Spell[], keys: readonly string[]): Spell[] {
  const byKey = new Map(spells.map((spell) => [spellKey(spell), spell]));
  const shown: Spell[] = [];
  for (const key of keys) {
    const spell = byKey.get(key);
    if (spell) shown.push(spell);
  }
  return shown;
}

/**
 * Filters the spell catalog on a worker. Search text waits 250ms.
 * Class, school, level, edition, and source apply on the next message.
 */
export function useSpellFilter(spells: readonly Spell[], filters: SpellFilters): Spell[] {
  const [debouncedQuery, setDebouncedQuery] = useState(filters.query);
  const [shown, setShown] = useState<Spell[]>(() => filterSpells(spells, filters));
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const spellsRef = useRef(spells);
  spellsRef.current = spells;

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedQuery(filters.query), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [filters.query]);

  useEffect(() => {
    if (typeof Worker === "undefined") return;
    const worker = new Worker(new URL("../../workers/spellFilter.worker.ts", import.meta.url), {
      type: "module",
    });
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<unknown>) => {
      if (!isSpellFilterResponse(event.data)) return;
      if (event.data.requestId !== requestIdRef.current) return;
      setShown(spellsForKeys(spellsRef.current, event.data.keys));
    };
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const activeFilters = useMemo<SpellFilters>(
    () => ({
      query: debouncedQuery,
      className: filters.className,
      subclass: filters.subclass,
      levels: filters.levels,
      school: filters.school,
      edition: filters.edition,
      source: filters.source,
    }),
    [
      debouncedQuery,
      filters.className,
      filters.subclass,
      filters.levels,
      filters.school,
      filters.edition,
      filters.source,
    ],
  );

  useEffect(() => {
    const worker = workerRef.current;
    worker?.postMessage({ type: "catalog", spells });
  }, [spells]);

  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) {
      setShown(filterSpells(spellsRef.current, activeFilters));
      return;
    }
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    worker.postMessage({ type: "filter", requestId, filters: activeFilters });
  }, [activeFilters, spells]);

  return shown;
}
