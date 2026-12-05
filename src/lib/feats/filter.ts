import { isRecord } from "@/lib/cards/appearance";
import { storedChoice, storedText } from "@/lib/cards/storedFilters";
import { FEAT_CATEGORIES, type Feat } from "@/lib/feats/types";

export type FeatFilters = {
  query: string;
  category: string;
};

export function defaultFeatFilters(): FeatFilters {
  return { query: "", category: "" };
}

export function normalizeFeatFilters(value: unknown): FeatFilters | null {
  if (!isRecord(value)) return null;
  return {
    query: storedText(value.query),
    category: storedChoice(value.category, FEAT_CATEGORIES),
  };
}

export function featMatches(feat: Feat, filters: FeatFilters): boolean {
  const query = filters.query.trim().toLowerCase();
  if (query && !feat.name.toLowerCase().includes(query)) return false;
  if (filters.category && feat.category !== filters.category) return false;
  return true;
}

export function filterFeats(feats: readonly Feat[], filters: FeatFilters): Feat[] {
  return feats.filter((feat) => featMatches(feat, filters));
}
