import type { Feat } from "@/lib/feats/types";

export type FeatFilters = {
  query: string;
  category: string;
};

export function defaultFeatFilters(): FeatFilters {
  return { query: "", category: "" };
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
