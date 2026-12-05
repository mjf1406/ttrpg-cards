import { createWorkshopStore } from "@/lib/cards/store";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import {
  defaultOptionAppearance,
  normalizeOptionAppearance,
  type OptionAppearance,
} from "@/lib/classOptions/appearance";
import { readClassOptions } from "@/lib/classOptions/catalog";
import type { ClassOption } from "@/lib/classOptions/types";

const store = createWorkshopStore<ClassOption, OptionAppearance>({
  storageKey: STORAGE_KEYS.classOptionWorkshop,
  emptyAppearance: defaultOptionAppearance,
  normalizeAppearance: normalizeOptionAppearance,
  readItems: readClassOptions,
});

export const readOptionWorkshop = store.read;
export const writeOptionWorkshop = store.write;
