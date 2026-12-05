import {
  defaultBackSettings,
  defaultSharedAppearance,
  defaultSizeOverrides,
  isRecord,
  normalizeSharedAppearance,
  type SizeOverrides,
} from "@/lib/cards/appearance";
import { mixHex } from "@/lib/cards/contrast";
import { loadMapPalette, type PaletteChoice } from "@/lib/cards/palettes";
import { OPTION_GROUPS, type OptionGroup } from "@/lib/classOptions/types";

export const OPTION_COLOR_MODES = ["group", "mono", "greyscale", "bw"] as const;
export type OptionColorMode = (typeof OPTION_COLOR_MODES)[number];

export const OPTION_PALETTE_IDS = ["classic", "bright", "muted", "heraldic"] as const;
export type OptionPaletteId = (typeof OPTION_PALETTE_IDS)[number];

export const DEFAULT_GROUP_COLORS: Record<OptionGroup, string> = {
  "Eldritch Invocation": "#5b3d86",
  Metamagic: "#3d6cb5",
  "Fighting Style": "#7a2e2e",
};

const BRIGHT_GROUPS: Record<OptionGroup, string> = {
  "Eldritch Invocation": "#7c3aed",
  Metamagic: "#1d4ed8",
  "Fighting Style": "#b91c1c",
};

const HERALDIC_GROUPS: Record<OptionGroup, string> = {
  "Eldritch Invocation": "#4a1c6b",
  Metamagic: "#0033a0",
  "Fighting Style": "#c8102e",
};

function muteGroups(colors: Record<OptionGroup, string>): Record<OptionGroup, string> {
  const next = { ...colors };
  for (const group of OPTION_GROUPS) next[group] = mixHex(colors[group], "#6b7280", 0.42);
  return next;
}

export const OPTION_PALETTES: readonly {
  id: OptionPaletteId;
  colors: Record<OptionGroup, string>;
}[] = [
  { id: "classic", colors: DEFAULT_GROUP_COLORS },
  { id: "bright", colors: BRIGHT_GROUPS },
  { id: "muted", colors: muteGroups(DEFAULT_GROUP_COLORS) },
  { id: "heraldic", colors: HERALDIC_GROUPS },
];

export type OptionLayout = SizeOverrides & {
  showName: boolean;
  showLevel: boolean;
  showGroup: boolean;
  showStats: boolean;
  showDescription: boolean;
  footerText: string;
};

export type OptionAppearance = ReturnType<typeof defaultSharedAppearance> & {
  colorMode: OptionColorMode;
  groupPalette: PaletteChoice<OptionPaletteId>;
  groupColors: Record<OptionGroup, string>;
  customGroupColors: Record<OptionGroup, string>;
  layout: OptionLayout;
};

export function defaultOptionLayout(): OptionLayout {
  return {
    showName: true,
    showLevel: true,
    showGroup: true,
    showStats: true,
    showDescription: true,
    footerText: "",
    ...defaultSizeOverrides(),
  };
}

export function defaultOptionAppearance(): OptionAppearance {
  return {
    ...defaultSharedAppearance(),
    colorMode: "group",
    groupPalette: "classic",
    groupColors: { ...DEFAULT_GROUP_COLORS },
    customGroupColors: { ...DEFAULT_GROUP_COLORS },
    layout: defaultOptionLayout(),
    back: defaultBackSettings(),
  };
}

function isColorMode(value: unknown): value is OptionColorMode {
  return (OPTION_COLOR_MODES as readonly string[]).includes(String(value));
}

export function normalizeOptionAppearance(value: unknown): OptionAppearance {
  const base = defaultOptionAppearance();
  const shared = normalizeSharedAppearance(value, base);
  if (!isRecord(value)) {
    return {
      ...base,
      ...shared,
      layout: base.layout,
      groupPalette: base.groupPalette,
      groupColors: base.groupColors,
      customGroupColors: base.customGroupColors,
      colorMode: base.colorMode,
    };
  }
  const loaded = loadMapPalette(
    OPTION_GROUPS,
    OPTION_PALETTE_IDS,
    OPTION_PALETTES,
    value.groupColors,
    value.groupPalette,
    value.customGroupColors,
    base.groupColors,
  );
  return {
    ...base,
    ...shared,
    colorMode: isColorMode(value.colorMode) ? value.colorMode : base.colorMode,
    groupPalette: loaded.palette,
    groupColors: loaded.colors,
    customGroupColors: loaded.customColors,
    layout: { ...base.layout, ...(isRecord(value.layout) ? value.layout : {}) },
  };
}
