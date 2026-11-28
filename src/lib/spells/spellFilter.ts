import type { SpellFilters } from "@/lib/spells/filter";
import type { Spell } from "@/lib/spells/types";

export type SpellFilterRequest =
  | { type: "catalog"; spells: Spell[] }
  | { type: "filter"; requestId: number; filters: SpellFilters };

export type SpellFilterResponse = {
  type: "result";
  requestId: number;
  keys: string[];
};

export function isSpellFilterResponse(value: unknown): value is SpellFilterResponse {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    record.type === "result" &&
    typeof record.requestId === "number" &&
    Array.isArray(record.keys) &&
    record.keys.every((key) => typeof key === "string")
  );
}
