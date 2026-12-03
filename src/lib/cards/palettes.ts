export const CUSTOM_PALETTE = "custom" as const;

export type PaletteChoice<Id extends string> = Id | typeof CUSTOM_PALETTE;

export type MapPaletteState<K extends string, Id extends string> = {
  palette: PaletteChoice<Id>;
  colors: Record<K, string>;
  customColors: Record<K, string>;
};

export type ListPaletteState<Id extends string> = {
  palette: PaletteChoice<Id>;
  colors: string[];
  customColors: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function sameColor(left: string, right: string): boolean {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

export function mapsMatch<K extends string>(
  keys: readonly K[],
  left: Record<K, string>,
  right: Record<K, string>,
): boolean {
  return keys.every((key) => sameColor(left[key], right[key]));
}

export function listsMatch(left: readonly string[], right: readonly string[]): boolean {
  return (
    left.length === right.length &&
    left.every((color, index) => sameColor(color, right[index] ?? ""))
  );
}

export function readPaletteId<Id extends string>(
  value: unknown,
  ids: readonly Id[],
): PaletteChoice<Id> | null {
  if (value === CUSTOM_PALETTE) return CUSTOM_PALETTE;
  if (typeof value === "string" && (ids as readonly string[]).includes(value)) return value as Id;
  return null;
}

export function readColorMap<K extends string>(
  keys: readonly K[],
  value: unknown,
  fallback: Record<K, string>,
): Record<K, string> {
  const next = { ...fallback };
  if (!isRecord(value)) return next;
  for (const key of keys) {
    const raw = value[key];
    if (typeof raw === "string" && raw.trim()) next[key] = raw.trim();
  }
  return next;
}

export function readColorList(value: unknown, fallback: readonly string[]): string[] {
  const next = [...fallback];
  if (!Array.isArray(value)) return next;
  for (let index = 0; index < fallback.length; index += 1) {
    const raw = value[index];
    if (typeof raw === "string" && raw.trim()) next[index] = raw.trim();
  }
  return next;
}

export function activeMapPalette<K extends string, Id extends string>(
  keys: readonly K[],
  colors: Record<K, string>,
  presets: readonly { id: Id; colors: Record<K, string> }[],
): PaletteChoice<Id> {
  const found = presets.find((preset) => mapsMatch(keys, preset.colors, colors));
  return found?.id ?? CUSTOM_PALETTE;
}

export function activeListPalette<Id extends string>(
  colors: readonly string[],
  presets: readonly { id: Id; colors: readonly string[] }[],
): PaletteChoice<Id> {
  const found = presets.find((preset) => listsMatch(colors, preset.colors));
  return found?.id ?? CUSTOM_PALETTE;
}

export function paletteChoices<Id extends string>(ids: readonly Id[]): (Id | "custom")[] {
  return [...ids, CUSTOM_PALETTE];
}

/** A stored id wins. Old saves have no id, so the live colors pick the set. */
export function resolvePaletteChoice<Id extends string>(
  stored: unknown,
  ids: readonly Id[],
  derived: PaletteChoice<Id>,
): PaletteChoice<Id> {
  return readPaletteId(stored, ids) ?? derived;
}

export function loadMapPalette<K extends string, Id extends string>(
  keys: readonly K[],
  ids: readonly Id[],
  presets: readonly { id: Id; colors: Record<K, string> }[],
  storedColors: unknown,
  storedPalette: unknown,
  storedCustom: unknown,
  fallback: Record<K, string>,
): MapPaletteState<K, Id> {
  const colors = readColorMap(keys, storedColors, fallback);
  const palette = resolvePaletteChoice(storedPalette, ids, activeMapPalette(keys, colors, presets));
  const customColors = readColorMap(keys, storedCustom, colors);
  return { palette, colors, customColors };
}

export function loadListPalette<Id extends string>(
  ids: readonly Id[],
  presets: readonly { id: Id; colors: readonly string[] }[],
  storedColors: unknown,
  storedPalette: unknown,
  storedCustom: unknown,
  fallback: readonly string[],
): ListPaletteState<Id> {
  const colors = readColorList(storedColors, fallback);
  const palette = resolvePaletteChoice(storedPalette, ids, activeListPalette(colors, presets));
  const customColors = readColorList(storedCustom, colors);
  return { palette, colors, customColors };
}

export function applyMapChoice<K extends string, Id extends string>(
  state: MapPaletteState<K, Id>,
  id: NoInfer<PaletteChoice<Id>>,
  presets: readonly { id: Id; colors: Record<K, string> }[],
): MapPaletteState<K, Id> {
  if (id === CUSTOM_PALETTE) {
    return { ...state, palette: CUSTOM_PALETTE, colors: { ...state.customColors } };
  }
  const preset = presets.find((item) => item.id === id) ?? presets[0];
  if (!preset) return { ...state, palette: CUSTOM_PALETTE, colors: { ...state.customColors } };
  return { ...state, palette: preset.id, colors: { ...preset.colors } };
}

export function editMapColor<K extends string, Id extends string>(
  state: MapPaletteState<K, Id>,
  key: NoInfer<K>,
  value: string,
): MapPaletteState<K, Id> {
  const colors = { ...state.colors, [key]: value };
  return { palette: CUSTOM_PALETTE, colors, customColors: colors };
}

export function applyListChoice<Id extends string>(
  state: ListPaletteState<Id>,
  id: NoInfer<PaletteChoice<Id>>,
  presets: readonly { id: Id; colors: readonly string[] }[],
): ListPaletteState<Id> {
  if (id === CUSTOM_PALETTE) {
    return { ...state, palette: CUSTOM_PALETTE, colors: [...state.customColors] };
  }
  const preset = presets.find((item) => item.id === id) ?? presets[0];
  if (!preset) return { ...state, palette: CUSTOM_PALETTE, colors: [...state.customColors] };
  return { ...state, palette: preset.id, colors: [...preset.colors] };
}

export function editListColor<Id extends string>(
  state: ListPaletteState<Id>,
  index: number,
  value: string,
): ListPaletteState<Id> {
  const colors = state.colors.map((color, item) => (item === index ? value : color));
  return { palette: CUSTOM_PALETTE, colors, customColors: colors };
}
