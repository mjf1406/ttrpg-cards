export const CARD_LOOKS = ["classic", "parchment", "modern", "ledger", "night", "custom"] as const;
export type CardLookId = (typeof CARD_LOOKS)[number];

export const HEADER_STYLES = ["fill", "line", "plain", "circles"] as const;
export type HeaderStyle = (typeof HEADER_STYLES)[number];

export const COLOR_PLACES = ["header", "line", "circles"] as const;
export type ColorPlace = (typeof COLOR_PLACES)[number];

export const NAME_CASES = ["upper", "normal"] as const;
export type NameCase = (typeof NAME_CASES)[number];

export const BORDER_STYLES = ["solid", "double", "none"] as const;
export type BorderStyle = (typeof BORDER_STYLES)[number];

export type CustomLook = {
  paper: string;
  ink: string;
  radius: number;
  header: HeaderStyle;
  nameCase: NameCase;
  border: BorderStyle;
};

export function isCardLook(value: unknown): value is CardLookId {
  return typeof value === "string" && (CARD_LOOKS as readonly string[]).includes(value);
}

export function defaultCustomLook(): CustomLook {
  return {
    paper: "#ffffff",
    ink: "#1c1917",
    radius: 8,
    header: "fill",
    nameCase: "upper",
    border: "solid",
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function clampRadius(value: number): number {
  return Math.min(24, Math.max(0, Math.round(value)));
}

export function readCustomLook(
  value: unknown,
  fallback: CustomLook = defaultCustomLook(),
): CustomLook {
  if (!isRecord(value)) return { ...fallback };
  const header = HEADER_STYLES.find((item) => item === value.header) ?? fallback.header;
  const nameCase = NAME_CASES.find((item) => item === value.nameCase) ?? fallback.nameCase;
  const border = BORDER_STYLES.find((item) => item === value.border) ?? fallback.border;
  return {
    paper:
      typeof value.paper === "string" && value.paper.trim() ? value.paper.trim() : fallback.paper,
    ink: typeof value.ink === "string" && value.ink.trim() ? value.ink.trim() : fallback.ink,
    radius:
      typeof value.radius === "number" && Number.isFinite(value.radius)
        ? clampRadius(value.radius)
        : fallback.radius,
    header,
    nameCase,
    border,
  };
}

export function isColorPlace(value: unknown): value is ColorPlace {
  return typeof value === "string" && (COLOR_PLACES as readonly string[]).includes(value);
}

/** The place a look uses when the user picks that look. */
export function colorPlaceForLook(look: CardLookId, custom: CustomLook): ColorPlace {
  if (look === "modern" || look === "ledger") return "circles";
  if (look === "custom") return colorPlaceForHeader(custom.header);
  return "header";
}

export function colorPlaceForHeader(header: HeaderStyle): ColorPlace {
  if (header === "fill") return "header";
  if (header === "line") return "line";
  return "circles";
}

export function headerForColorPlace(place: ColorPlace): HeaderStyle {
  if (place === "header") return "fill";
  if (place === "line") return "line";
  return "circles";
}

/**
 * An old save has no place. A Custom line or plain header keeps no header
 * color, so the accent moves to the circles.
 */
export function readColorPlace(value: unknown, look: CardLookId, custom: CustomLook): ColorPlace {
  if (isColorPlace(value)) return value;
  if (look === "custom" && (custom.header === "line" || custom.header === "plain"))
    return "circles";
  return colorPlaceForLook(look, custom);
}

export function cardLookClass(look: CardLookId, place: ColorPlace): string {
  const lookClass = `look-${look}`;
  if (place === "line") return `${lookClass} header-line color-line`;
  if (place === "circles") return `${lookClass} header-plain color-circles`;
  return `${lookClass} color-header`;
}

/** CSS variables for the custom look. Named looks set these in CSS. */
export function customLookVars(custom: CustomLook): Record<string, string> {
  const borderWidth = custom.border === "none" ? "0px" : custom.border === "double" ? "3px" : "1px";
  return {
    "--card-paper": custom.paper,
    "--card-ink": custom.ink,
    "--card-radius": `${custom.radius}px`,
    "--card-name-case": custom.nameCase === "upper" ? "uppercase" : "none",
    "--card-border-style": custom.border === "none" ? "solid" : custom.border,
    "--card-border-width": borderWidth,
  };
}
