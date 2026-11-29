import rawFeats from "@/jsons/feats.json" with { type: "json" };

import { isRecord } from "@/lib/cards/appearance";
import { featKey, type Feat, type FeatBenefit } from "@/lib/feats/types";

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readBenefits(value: unknown): FeatBenefit[] {
  if (!Array.isArray(value)) return [];
  const benefits: FeatBenefit[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const name = asString(entry.name).trim();
    const text = asString(entry.text).trim();
    if (!name && !text) continue;
    benefits.push({ name, text });
  }
  return benefits;
}

export function normalizeFeat(raw: unknown): Feat | null {
  if (!isRecord(raw)) return null;
  const id = asString(raw.id).trim();
  const name = asString(raw.name).trim();
  if (!id || !name) return null;
  return {
    id,
    name,
    category: asString(raw.category).trim(),
    prerequisite: asString(raw.prerequisite).trim(),
    repeatable: raw.repeatable === true,
    description: asString(raw.description),
    benefits: readBenefits(raw.benefits),
  };
}

let cache: Feat[] | null = null;

export function bundledFeats(): Feat[] {
  if (!cache) {
    const feats: Feat[] = [];
    const seen = new Set<string>();
    for (const entry of rawFeats) {
      const feat = normalizeFeat(entry);
      if (!feat) continue;
      const key = featKey(feat);
      if (seen.has(key)) continue;
      seen.add(key);
      feats.push(feat);
    }
    cache = feats;
  }
  return cache;
}

export function readFeats(value: unknown): Feat[] {
  if (!Array.isArray(value)) return [];
  const feats: Feat[] = [];
  for (const entry of value) {
    const feat = normalizeFeat(entry);
    if (feat) feats.push(feat);
  }
  return feats;
}
