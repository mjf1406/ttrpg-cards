import { markdownToSpellHtml, sanitizeSpellHtml } from "@/lib/spells/html";
import { normalizeSpell } from "@/lib/spells/catalog";
import type { Spell, SpellEdition } from "@/lib/spells/types";

const SCHOOL_CODES: Record<string, string> = {
  A: "Abjuration",
  C: "Conjuration",
  D: "Divination",
  E: "Enchantment",
  V: "Evocation",
  I: "Illusion",
  N: "Necromancy",
  T: "Transmutation",
};

type ToolsTime = { number?: number; unit?: string };
type ToolsDistance = { type?: string; amount?: number };
type ToolsRange = { type?: string; distance?: ToolsDistance };
type ToolsComponents = { v?: boolean; s?: boolean; m?: string | { text?: string } };
type ToolsDuration = {
  type?: string;
  duration?: { amount?: number; type?: string };
  concentration?: boolean;
};
type ToolsEntry =
  | string
  | { type?: string; name?: string; entries?: ToolsEntry[]; items?: ToolsEntry[] };

type ToolsSpell = {
  name?: string;
  source?: string;
  level?: number;
  school?: string;
  time?: ToolsTime[];
  range?: ToolsRange;
  components?: ToolsComponents;
  duration?: ToolsDuration[];
  entries?: ToolsEntry[];
  entriesHigherLevel?: ToolsEntry[];
  meta?: { ritual?: boolean };
  classes?: { fromClassList?: Array<{ name?: string }> };
  subclass?: Array<{ class?: { name?: string }; subclass?: { name?: string } }>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function looksLikeToolsSpell(value: Record<string, unknown>): boolean {
  return Array.isArray(value.entries) || Array.isArray(value.time) || isRecord(value.components);
}

function joinUnit(number: number | undefined, unit: string | undefined): string {
  if (!unit) return "";
  const count = number ?? 1;
  const label = unit.replaceAll("bonus", "bonus action");
  return count === 1 ? `1 ${label}` : `${count} ${label}s`;
}

function formatRange(range: ToolsRange | undefined): string {
  if (!range) return "Self";
  if (range.type === "point" && range.distance?.amount) {
    const unit = range.distance.type === "miles" ? "miles" : "feet";
    return `${range.distance.amount} ${unit}`;
  }
  if (range.type === "radius" && range.distance?.amount) {
    return `Self (${range.distance.amount}-foot radius)`;
  }
  if (range.type === "special") return "Special";
  if (range.type === "touch") return "Touch";
  if (range.type === "sight") return "Sight";
  if (range.distance?.type === "self") return "Self";
  if (range.distance?.type === "touch") return "Touch";
  if (range.distance?.type === "sight") return "Sight";
  if (range.distance?.type === "unlimited") return "Unlimited";
  return "Self";
}

function formatComponents(components: ToolsComponents | undefined): string {
  if (!components) return "";
  const parts: string[] = [];
  if (components.v) parts.push("V");
  if (components.s) parts.push("S");
  if (components.m) {
    const text = typeof components.m === "string" ? components.m : (components.m.text ?? "");
    parts.push(text ? `M (${text})` : "M");
  }
  return parts.join(", ");
}

function formatDuration(duration: ToolsDuration[] | undefined): {
  text: string;
  concentration: boolean;
} {
  const first = duration?.[0];
  if (!first) return { text: "Instantaneous", concentration: false };
  if (first.type === "instant") return { text: "Instantaneous", concentration: false };
  if (first.type === "permanent") return { text: "Until dispelled", concentration: false };
  if (first.type === "special") return { text: "Special", concentration: false };
  const amount = first.duration?.amount;
  const unit = first.duration?.type;
  const span = amount && unit ? joinUnit(amount, unit) : "Special";
  if (first.concentration) return { text: `Concentration, up to ${span}`, concentration: true };
  return { text: span, concentration: false };
}

function entriesToHtml(entries: ToolsEntry[] | undefined): string {
  if (!entries) return "";
  const chunks: string[] = [];
  for (const entry of entries) {
    if (typeof entry === "string") {
      chunks.push(`<p>${entry}</p>`);
      continue;
    }
    if (entry.type === "list" && entry.items) {
      chunks.push(
        `<ul>${entry.items.map((item) => `<li>${typeof item === "string" ? item : ""}</li>`).join("")}</ul>`,
      );
      continue;
    }
    if (entry.entries) {
      const inner = entriesToHtml(entry.entries);
      chunks.push(entry.name ? `<p><strong>${entry.name}.</strong></p>${inner}` : inner);
    }
  }
  return sanitizeSpellHtml(chunks.join(""));
}

function toolsToSpell(raw: ToolsSpell): Spell | null {
  const name = raw.name?.trim();
  if (!name) return null;
  const duration = formatDuration(raw.duration);
  const classes = (raw.classes?.fromClassList ?? [])
    .map((entry) => entry.name?.trim() ?? "")
    .filter(Boolean);
  const subclasses = (raw.subclass ?? [])
    .map((entry) => {
      const className = entry.class?.name?.trim();
      const subclass = entry.subclass?.name?.trim();
      if (!className || !subclass) return "";
      return `${className}: ${subclass}`;
    })
    .filter(Boolean);
  const schoolCode = raw.school ?? "";
  return {
    name,
    source: raw.source?.trim() || "Custom",
    edition: "unknown",
    level: typeof raw.level === "number" ? raw.level : 0,
    school: SCHOOL_CODES[schoolCode] ?? (schoolCode || "Evocation"),
    ritual: raw.meta?.ritual === true,
    concentration: duration.concentration,
    castingTime: joinUnit(raw.time?.[0]?.number, raw.time?.[0]?.unit) || "1 action",
    range: formatRange(raw.range),
    components: formatComponents(raw.components),
    duration: duration.text,
    description: entriesToHtml(raw.entries),
    atHigherLevels: entriesToHtml(raw.entriesHigherLevel),
    classes,
    subclasses,
  };
}

function collectToolsSpells(value: unknown, into: Spell[]): void {
  if (Array.isArray(value)) {
    for (const entry of value) collectToolsSpells(entry, into);
    return;
  }
  if (!isRecord(value)) return;
  if (typeof value.name === "string" && looksLikeToolsSpell(value)) {
    const spell = toolsToSpell(value as ToolsSpell);
    if (spell) into.push(spell);
    return;
  }
  if (Array.isArray(value.spell)) {
    collectToolsSpells(value.spell, into);
  }
}

export function importSpellDocument(
  value: unknown,
  fallbackEdition: SpellEdition = "unknown",
): Spell[] {
  if (
    Array.isArray(value) &&
    value.every(
      (entry) => isRecord(entry) && typeof entry.name === "string" && !looksLikeToolsSpell(entry),
    )
  ) {
    const spells: Spell[] = [];
    for (const entry of value) {
      if (!isRecord(entry)) continue;
      const spell = normalizeSpell(entry, fallbackEdition);
      if (spell) spells.push(spell);
    }
    return spells;
  }
  const tools: Spell[] = [];
  collectToolsSpells(value, tools);
  if (tools.length > 0) return tools;
  if (Array.isArray(value)) {
    const spells: Spell[] = [];
    for (const entry of value) {
      if (!isRecord(entry)) continue;
      const spell = normalizeSpell(entry, fallbackEdition);
      if (spell) spells.push(spell);
    }
    return spells;
  }
  return [];
}

export function spellFromCustomForm(input: {
  name: string;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  classes: string[];
  description: string;
  atHigherLevels: string;
}): Spell {
  return {
    name: input.name.trim(),
    source: "Custom",
    edition: "unknown",
    level: input.level,
    school: input.school,
    ritual: input.ritual,
    concentration: input.concentration,
    castingTime: input.castingTime.trim() || "1 action",
    range: input.range.trim() || "Self",
    components: input.components.trim() || "V",
    duration: input.duration.trim() || "Instantaneous",
    description: markdownToSpellHtml(input.description),
    atHigherLevels: markdownToSpellHtml(input.atHigherLevels),
    classes: input.classes,
    subclasses: [],
  };
}
