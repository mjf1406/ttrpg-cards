import { useCallback, useState, type Dispatch, type SetStateAction } from "react";

import { readStoredJson, writeStoredJson } from "@/lib/cards/storedFilters";

/**
 * Browse filters for one catalog page.
 * Each change is saved, so a closed tab and a reload keep the same filters.
 */
export function useStoredFilters<T>(
  key: string,
  fallback: () => T,
  normalize: (value: unknown) => T | null,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => readStoredJson(key, fallback, normalize));
  const setStored = useCallback(
    (action: SetStateAction<T>) => {
      setValue((current) => {
        const next = typeof action === "function" ? (action as (prev: T) => T)(current) : action;
        writeStoredJson(key, next);
        return next;
      });
    },
    [key],
  );
  return [value, setStored];
}
