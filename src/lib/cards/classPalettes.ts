import { mixHex } from "@/lib/cards/contrast";

export const CLASS_PALETTE_IDS = ["classic", "bright", "muted", "heraldic"] as const;
export type ClassPaletteId = (typeof CLASS_PALETTE_IDS)[number];

export const ALL_CLASS_NAMES = [
  "Artificer",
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

export type AnyClassName = (typeof ALL_CLASS_NAMES)[number];
export type ClassColorMap = Record<AnyClassName, string>;

const CLASSIC: ClassColorMap = {
  Artificer: "#7a5b3a",
  Barbarian: "#8a3a3a",
  Bard: "#b84d7a",
  Cleric: "#d4c07a",
  Druid: "#3f7a45",
  Fighter: "#7a4a32",
  Monk: "#c4a035",
  Paladin: "#c9a24a",
  Ranger: "#4d7a3a",
  Rogue: "#3e4a5c",
  Sorcerer: "#b84545",
  Warlock: "#6a3d78",
  Wizard: "#3a5f99",
};

const BRIGHT: ClassColorMap = {
  Artificer: "#d97706",
  Barbarian: "#dc2626",
  Bard: "#db2777",
  Cleric: "#fbbf24",
  Druid: "#16a34a",
  Fighter: "#78716c",
  Monk: "#f97316",
  Paladin: "#eab308",
  Ranger: "#65a30d",
  Rogue: "#334155",
  Sorcerer: "#e11d48",
  Warlock: "#9333ea",
  Wizard: "#2563eb",
};

/** Heraldic tinctures: gules, purpure, or, vert, sable, tenné, azure, sanguine. */
const HERALDIC: ClassColorMap = {
  Artificer: "#9a3412",
  Barbarian: "#9f1239",
  Bard: "#7e22ce",
  Cleric: "#a16207",
  Druid: "#166534",
  Fighter: "#44403c",
  Monk: "#c2410c",
  Paladin: "#ca8a04",
  Ranger: "#3f6212",
  Rogue: "#1e293b",
  Sorcerer: "#be123c",
  Warlock: "#581c87",
  Wizard: "#1e3a8a",
};

function mute(colors: ClassColorMap): ClassColorMap {
  const next = { ...colors };
  for (const name of ALL_CLASS_NAMES) next[name] = mixHex(colors[name], "#6b7280", 0.42);
  return next;
}

export const CLASS_PALETTES: readonly { id: ClassPaletteId; colors: ClassColorMap }[] = [
  { id: "classic", colors: CLASSIC },
  { id: "bright", colors: BRIGHT },
  { id: "muted", colors: mute(CLASSIC) },
  { id: "heraldic", colors: HERALDIC },
];

export function classPalette(id: ClassPaletteId): ClassColorMap {
  return CLASS_PALETTES.find((item) => item.id === id)?.colors ?? CLASSIC;
}

export function pickClassColors<K extends AnyClassName>(
  colors: ClassColorMap,
  keys: readonly K[],
): Record<K, string> {
  const next = {} as Record<K, string>;
  for (const key of keys) next[key] = colors[key];
  return next;
}
