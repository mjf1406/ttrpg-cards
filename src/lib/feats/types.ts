export const FEAT_CATEGORIES = ["Origin", "General", "Fighting Style", "Epic Boon"] as const;

export type FeatCategory = (typeof FEAT_CATEGORIES)[number];

export const FEAT_CATEGORY_LABEL_KEYS = {
  Origin: "category_Origin",
  General: "category_General",
  "Fighting Style": "category_FightingStyle",
  "Epic Boon": "category_EpicBoon",
} as const satisfies Record<FeatCategory, string>;

export type FeatBenefit = {
  name: string;
  text: string;
};

export type Feat = {
  id: string;
  name: string;
  category: string;
  prerequisite: string;
  repeatable: boolean;
  description: string;
  benefits: FeatBenefit[];
};

export function featKey(feat: Pick<Feat, "id">): string {
  return feat.id;
}

export function isFeatCategory(value: string): value is FeatCategory {
  return (FEAT_CATEGORIES as readonly string[]).includes(value);
}

/** Lowest character level that can take the feat. Origin feats are level 1. */
export function featLevel(feat: Pick<Feat, "category" | "prerequisite">): number | null {
  const match = /\bLevel\s+(\d+)/i.exec(feat.prerequisite);
  if (match) {
    const level = Number(match[1]);
    if (level >= 1 && level <= 20) return level;
  }
  if (feat.category === "Origin") return 1;
  return null;
}
