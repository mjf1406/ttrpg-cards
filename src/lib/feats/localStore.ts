import { createWorkshopStore } from "@/lib/cards/store";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import {
  defaultFeatAppearance,
  normalizeFeatAppearance,
  type FeatAppearance,
} from "@/lib/feats/appearance";
import { readFeats } from "@/lib/feats/catalog";
import type { Feat } from "@/lib/feats/types";

const store = createWorkshopStore<Feat, FeatAppearance>({
  storageKey: STORAGE_KEYS.featWorkshop,
  emptyAppearance: defaultFeatAppearance,
  normalizeAppearance: normalizeFeatAppearance,
  readItems: readFeats,
});

export const readFeatWorkshop = store.read;
export const writeFeatWorkshop = store.write;
