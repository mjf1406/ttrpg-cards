import type { ClassFeature } from "@/lib/classFeatures/types";

export type FeatureFilters = {
  query: string;
  className: string;
  subclassId: string;
};

export function defaultFeatureFilters(): FeatureFilters {
  return { query: "", className: "", subclassId: "" };
}

export function featureMatches(feature: ClassFeature, filters: FeatureFilters): boolean {
  const query = filters.query.trim().toLowerCase();
  if (
    query &&
    !`${feature.name} ${feature.className} ${feature.subclassName}`.toLowerCase().includes(query)
  ) {
    return false;
  }
  if (filters.className && feature.className !== filters.className) return false;
  if (filters.subclassId === "core" && feature.subclassId) return false;
  if (
    filters.subclassId &&
    filters.subclassId !== "core" &&
    feature.subclassId !== filters.subclassId
  ) {
    return false;
  }
  return true;
}

export function filterFeatures(
  features: readonly ClassFeature[],
  filters: FeatureFilters,
): ClassFeature[] {
  return features.filter((feature) => featureMatches(feature, filters));
}

export function subclassChoices(
  features: readonly ClassFeature[],
  className: string,
): Array<{ id: string; name: string }> {
  if (!className) return [];
  const choices = new Map<string, string>();
  for (const feature of features) {
    if (feature.className !== className || !feature.subclassId) continue;
    choices.set(feature.subclassId, feature.subclassName);
  }
  return [...choices.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name));
}
