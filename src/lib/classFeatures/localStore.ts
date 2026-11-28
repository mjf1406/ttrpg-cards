import { createWorkshopStore } from "@/lib/cards/store";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import {
  defaultFeatureAppearance,
  normalizeFeatureAppearance,
  type FeatureAppearance,
} from "@/lib/classFeatures/appearance";
import { readClassFeatures } from "@/lib/classFeatures/catalog";
import type { ClassFeature } from "@/lib/classFeatures/types";

const store = createWorkshopStore<ClassFeature, FeatureAppearance>({
  storageKey: STORAGE_KEYS.classFeatureWorkshop,
  emptyAppearance: defaultFeatureAppearance,
  normalizeAppearance: normalizeFeatureAppearance,
  readItems: readClassFeatures,
});

export const readFeatureWorkshop = store.read;
export const writeFeatureWorkshop = store.write;
