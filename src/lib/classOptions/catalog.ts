import { isRecord } from "@/lib/cards/appearance";
import { featsFrom } from "@/lib/feats/catalog";
import type { Feat } from "@/lib/feats/types";

import {
  isOptionGroup,
  optionKey,
  type ClassOption,
  type ClassOptionEntry,
  type OptionGroup,
} from "@/lib/classOptions/types";

const GROUP_BY_CLASS: Record<string, OptionGroup> = {
  Warlock: "Eldritch Invocation",
  Sorcerer: "Metamagic",
};

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readEntries(value: unknown): ClassOptionEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: ClassOptionEntry[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const name = asString(entry.name).trim();
    const text = asString(entry.text).trim();
    if (!name && !text) continue;
    entries.push({ name, text });
  }
  return entries;
}

export function normalizeClassOption(raw: unknown): ClassOption | null {
  if (!isRecord(raw)) return null;
  const id = asString(raw.id).trim();
  const name = asString(raw.name).trim();
  const group = asString(raw.group).trim();
  if (!id || !name || !isOptionGroup(group)) return null;
  return {
    id,
    name,
    group,
    className: asString(raw.className).trim(),
    prerequisite: asString(raw.prerequisite).trim(),
    cost: asString(raw.cost).trim(),
    repeatable: raw.repeatable === true,
    description: asString(raw.description),
    entries: readEntries(raw.entries),
  };
}

export function classOptionsFrom(raw: unknown): ClassOption[] {
  if (!Array.isArray(raw)) return [];
  const options: ClassOption[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (!isRecord(entry)) continue;
    const className = asString(entry.name).trim();
    const group = GROUP_BY_CLASS[className];
    if (!group || !Array.isArray(entry.options)) continue;
    for (const option of entry.options) {
      if (!isRecord(option)) continue;
      const parsed = normalizeClassOption({ ...option, group, className });
      if (!parsed) continue;
      const key = optionKey(parsed);
      if (seen.has(key)) continue;
      seen.add(key);
      options.push(parsed);
    }
  }
  return options;
}

export function fightingStyleOption(feat: Feat): ClassOption | null {
  if (feat.category !== "Fighting Style") return null;
  return {
    id: feat.id,
    name: feat.name,
    group: "Fighting Style",
    className: "",
    prerequisite: feat.prerequisite,
    cost: "",
    repeatable: feat.repeatable,
    description: feat.description,
    entries: feat.benefits,
  };
}

export function fightingStylesFrom(raw: unknown): ClassOption[] {
  return featsFrom(raw).flatMap((feat) => {
    const option = fightingStyleOption(feat);
    return option ? [option] : [];
  });
}

export function fightingStylesFromFeats(feats: readonly Feat[]): ClassOption[] {
  return feats.flatMap((feat) => {
    const option = fightingStyleOption(feat);
    return option ? [option] : [];
  });
}

export function mergeClassOptions(
  options: readonly ClassOption[],
  styles: readonly ClassOption[],
): ClassOption[] {
  const seen = new Set(options.map(optionKey));
  const extra = styles.filter((style) => {
    const key = optionKey(style);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return [...options, ...extra];
}

export function readClassOptions(value: unknown): ClassOption[] {
  if (!Array.isArray(value)) return [];
  const options: ClassOption[] = [];
  for (const entry of value) {
    const option = normalizeClassOption(entry);
    if (option) options.push(option);
  }
  return options;
}
