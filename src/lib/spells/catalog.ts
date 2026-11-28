import srd2014 from "../../../srd-spells.json" with { type: "json" };
import srd2024 from "../../../srd-spells-2024.json" with { type: "json" };

import { sanitizeSpellHtml } from "@/lib/spells/html";
import { spellKey, type Spell, type SpellEdition } from "@/lib/spells/types";

type RawSpell = {
  name?: unknown;
  source?: unknown;
  edition?: unknown;
  level?: unknown;
  school?: unknown;
  ritual?: unknown;
  concentration?: unknown;
  casting_time?: unknown;
  castingTime?: unknown;
  range?: unknown;
  components?: unknown;
  duration?: unknown;
  description?: unknown;
  at_higher_levels?: unknown;
  atHigherLevels?: unknown;
  classes?: unknown;
  subclasses?: unknown;
};

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function asEdition(value: unknown, fallback: SpellEdition): SpellEdition {
  if (value === "2014" || value === "2024" || value === "unknown") return value;
  return fallback;
}

export function normalizeSpell(raw: RawSpell, fallbackEdition: SpellEdition): Spell | null {
  const name = asString(raw.name).trim();
  if (!name) return null;
  const level = typeof raw.level === "number" && Number.isFinite(raw.level) ? raw.level : 0;
  return {
    name,
    source: asString(raw.source, "Custom").trim() || "Custom",
    edition: asEdition(raw.edition, fallbackEdition),
    level: Math.min(9, Math.max(0, Math.trunc(level))),
    school: asString(raw.school, "Evocation").trim() || "Evocation",
    ritual: raw.ritual === true,
    concentration: raw.concentration === true,
    castingTime: asString(raw.casting_time, asString(raw.castingTime, "1 action")),
    range: asString(raw.range, "Self"),
    components: asString(raw.components, "V"),
    duration: asString(raw.duration, "Instantaneous"),
    description: sanitizeSpellHtml(asString(raw.description)),
    atHigherLevels: sanitizeSpellHtml(asString(raw.at_higher_levels, asString(raw.atHigherLevels))),
    classes: asStringList(raw.classes),
    subclasses: asStringList(raw.subclasses),
  };
}

function fromFile(raw: unknown, edition: SpellEdition): Spell[] {
  if (!Array.isArray(raw)) return [];
  const spells: Spell[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const spell = normalizeSpell(entry as RawSpell, edition);
    if (spell) spells.push(spell);
  }
  return spells;
}

let bundledCache: Spell[] | null = null;

export function bundledSpells(): Spell[] {
  if (!bundledCache) {
    const seen = new Set<string>();
    const spells = [...fromFile(srd2014, "2014"), ...fromFile(srd2024, "2024")];
    bundledCache = spells.filter((spell) => {
      const key = spellKey(spell);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  return bundledCache;
}

export function spellMap(spells: readonly Spell[]): Map<string, Spell> {
  return new Map(spells.map((spell) => [spellKey(spell), spell]));
}
