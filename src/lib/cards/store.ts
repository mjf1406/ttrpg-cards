import { normalizePrintPaper, type PrintPaperChoice } from "@/lib/cards/print";
import { isRecord } from "@/lib/cards/appearance";

export type StoredList<T, A> = {
  name: string;
  keys: string[];
  customs: T[];
  appearance: A;
};

export type StoredPreset<A> = {
  name: string;
  appearance: A;
  print: PrintPaperChoice;
};

export type WorkshopSnapshot<T, A> = {
  keys: string[];
  appearance: A;
  lists: StoredList<T, A>[];
  presets: StoredPreset<A>[];
  customs: T[];
  /** Null means the bundled catalog. */
  catalog: T[] | null;
};

export type WorkshopStore<T, A> = {
  empty: () => WorkshopSnapshot<T, A>;
  read: () => WorkshopSnapshot<T, A>;
  write: (snapshot: WorkshopSnapshot<T, A>) => void;
};

function readKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((key): key is string => typeof key === "string");
}

export function createWorkshopStore<T, A>(config: {
  storageKey: string;
  emptyAppearance: () => A;
  normalizeAppearance: (value: unknown) => A;
  readItems: (value: unknown) => T[];
}): WorkshopStore<T, A> {
  const empty = (): WorkshopSnapshot<T, A> => ({
    keys: [],
    appearance: config.emptyAppearance(),
    lists: [],
    presets: [],
    customs: [],
    catalog: null,
  });

  const readLists = (value: unknown): StoredList<T, A>[] => {
    if (!Array.isArray(value)) return [];
    const lists: StoredList<T, A>[] = [];
    for (const entry of value) {
      if (!isRecord(entry) || typeof entry.name !== "string" || !entry.name.trim()) continue;
      lists.push({
        name: entry.name.trim(),
        keys: readKeys(entry.keys),
        customs: config.readItems(entry.customs),
        appearance: config.normalizeAppearance(entry.appearance),
      });
    }
    return lists;
  };

  const readPresets = (value: unknown): StoredPreset<A>[] => {
    if (!Array.isArray(value)) return [];
    const presets: StoredPreset<A>[] = [];
    for (const entry of value) {
      if (!isRecord(entry) || typeof entry.name !== "string" || !entry.name.trim()) continue;
      presets.push({
        name: entry.name.trim(),
        appearance: config.normalizeAppearance(entry.appearance),
        print: normalizePrintPaper(entry.print),
      });
    }
    return presets;
  };

  return {
    empty,
    read: () => {
      if (typeof localStorage === "undefined") return empty();
      try {
        const raw = localStorage.getItem(config.storageKey);
        if (!raw) return empty();
        const parsed: unknown = JSON.parse(raw);
        if (!isRecord(parsed)) return empty();
        return {
          keys: readKeys(parsed.keys),
          appearance: config.normalizeAppearance(parsed.appearance),
          lists: readLists(parsed.lists),
          presets: readPresets(parsed.presets),
          customs: config.readItems(parsed.customs),
          catalog:
            parsed.catalog === null || parsed.catalog === undefined
              ? null
              : config.readItems(parsed.catalog),
        };
      } catch {
        return empty();
      }
    },
    write: (snapshot) => {
      localStorage.setItem(config.storageKey, JSON.stringify(snapshot));
    },
  };
}
