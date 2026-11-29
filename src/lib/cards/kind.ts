export const CARD_KINDS = ["spell", "weapon", "classFeature", "monster", "feat"] as const;

export type CardKind = (typeof CARD_KINDS)[number];

export function isCardKind(value: unknown): value is CardKind {
  return typeof value === "string" && (CARD_KINDS as readonly string[]).includes(value);
}

export const CARD_KIND_ROUTES = {
  spell: "/",
  weapon: "/items",
  classFeature: "/class-features",
  monster: "/monsters",
  feat: "/feats",
} as const;
