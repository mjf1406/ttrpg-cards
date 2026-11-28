export const CARD_KINDS = ["spell", "weapon", "classFeature"] as const;

export type CardKind = (typeof CARD_KINDS)[number];

export function isCardKind(value: unknown): value is CardKind {
  return value === "spell" || value === "weapon" || value === "classFeature";
}

export const CARD_KIND_ROUTES = {
  spell: "/",
  weapon: "/items",
  classFeature: "/class-features",
} as const;
