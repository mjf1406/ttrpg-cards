import rawClasses from "@/jsons/classes.json" with { type: "json" };

import { isRecord } from "@/lib/cards/appearance";
import type { ClassFeature, FeatureEntry, FeatureTable } from "@/lib/classFeatures/types";

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readEntries(value: unknown): FeatureEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: FeatureEntry[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const name = asString(entry.name).trim();
    const text = asString(entry.text).trim();
    if (!name && !text) continue;
    entries.push({ name, text });
  }
  return entries;
}

function readTables(value: unknown): FeatureTable[] {
  if (!Array.isArray(value)) return [];
  const tables: FeatureTable[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const columns = Array.isArray(entry.columns)
      ? entry.columns.filter((column): column is string => typeof column === "string")
      : [];
    const rows = Array.isArray(entry.rows)
      ? entry.rows
          .filter((row): row is unknown[] => Array.isArray(row))
          .map((row) => row.map((cell) => (typeof cell === "string" ? cell : "")))
      : [];
    const rawNote = asString(entry.note).trim() || asString(entry.raw).trim();
    const note = /^[*†]/.test(rawNote) ? rawNote : "";
    tables.push({ name: asString(entry.name).trim(), columns, rows, ...(note ? { note } : {}) });
  }
  return tables;
}

function readFeature(
  raw: unknown,
  classId: string,
  className: string,
  subclassId: string,
  subclassName: string,
): Omit<ClassFeature, "id"> | null {
  if (!isRecord(raw)) return null;
  const name = asString(raw.name).trim();
  if (!name) return null;
  const level =
    typeof raw.level === "number" && Number.isFinite(raw.level) ? Math.trunc(raw.level) : 1;
  return {
    classId,
    className,
    subclassId,
    subclassName,
    level,
    name,
    description: asString(raw.description),
    entries: readEntries(raw.entries),
    tables: readTables(raw.tables),
  };
}

function withId(feature: Omit<ClassFeature, "id">, seen: Set<string>): ClassFeature {
  const base = `${feature.classId}\u001f${feature.subclassId}\u001f${feature.level}\u001f${feature.name}`;
  let id = base;
  let suffix = 2;
  while (seen.has(id)) {
    id = `${base}\u001f${suffix}`;
    suffix += 1;
  }
  seen.add(id);
  return { ...feature, id };
}

let bundledCache: ClassFeature[] | null = null;

export function bundledClassFeatures(): ClassFeature[] {
  if (bundledCache) return bundledCache;
  const features: ClassFeature[] = [];
  const seen = new Set<string>();
  for (const entry of rawClasses) {
    if (!isRecord(entry)) continue;
    const classId = asString(entry.id).trim();
    const className = asString(entry.name).trim();
    if (!classId || !className) continue;
    if (Array.isArray(entry.features)) {
      for (const feature of entry.features) {
        const parsed = readFeature(feature, classId, className, "", "");
        if (parsed) features.push(withId(parsed, seen));
      }
    }
    if (!Array.isArray(entry.subclasses)) continue;
    for (const subclass of entry.subclasses) {
      if (!isRecord(subclass)) continue;
      const subclassId = asString(subclass.id).trim();
      const subclassName = asString(subclass.name).trim();
      if (!subclassId || !Array.isArray(subclass.features)) continue;
      for (const feature of subclass.features) {
        const parsed = readFeature(feature, classId, className, subclassId, subclassName);
        if (parsed) features.push(withId(parsed, seen));
      }
    }
  }
  bundledCache = features;
  return features;
}

export function normalizeClassFeature(raw: unknown): ClassFeature | null {
  if (!isRecord(raw)) return null;
  const name = asString(raw.name).trim();
  const classId = asString(raw.classId).trim();
  const className = asString(raw.className).trim();
  if (!name || !classId || !className) return null;
  const level =
    typeof raw.level === "number" && Number.isFinite(raw.level) ? Math.trunc(raw.level) : 1;
  const subclassId = asString(raw.subclassId).trim();
  const id = asString(raw.id).trim() || `${classId}\u001f${subclassId}\u001f${level}\u001f${name}`;
  return {
    id,
    classId,
    className,
    subclassId,
    subclassName: asString(raw.subclassName).trim(),
    level,
    name,
    description: asString(raw.description),
    entries: readEntries(raw.entries),
    tables: readTables(raw.tables),
  };
}

export function readClassFeatures(value: unknown): ClassFeature[] {
  if (!Array.isArray(value)) return [];
  const features: ClassFeature[] = [];
  for (const entry of value) {
    const feature = normalizeClassFeature(entry);
    if (feature) features.push(feature);
  }
  return features;
}
