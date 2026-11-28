export const FEATURE_CLASSES = [
  "Barbarian",
  "Bard",
  "Cleric",
  "Druid",
  "Fighter",
  "Monk",
  "Paladin",
  "Ranger",
  "Rogue",
  "Sorcerer",
  "Warlock",
  "Wizard",
] as const;

export type FeatureClassName = (typeof FEATURE_CLASSES)[number];

export type FeatureEntry = {
  name: string;
  text: string;
};

export type FeatureTable = {
  name: string;
  columns: string[];
  rows: string[][];
  note?: string;
};

export type ClassFeature = {
  id: string;
  classId: string;
  className: string;
  subclassId: string;
  subclassName: string;
  level: number;
  name: string;
  description: string;
  entries: FeatureEntry[];
  tables: FeatureTable[];
};

export function featureKey(feature: Pick<ClassFeature, "id">): string {
  return feature.id;
}

export function isFeatureClass(value: string): value is FeatureClassName {
  return (FEATURE_CLASSES as readonly string[]).includes(value);
}
