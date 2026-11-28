import { filterSpells, type SpellFilters } from "@/lib/spells/filter";
import { type SpellFilterRequest, type SpellFilterResponse } from "@/lib/spells/spellFilter";
import { spellKey, type Spell } from "@/lib/spells/types";

let spells: Spell[] = [];

function isRequest(value: unknown): value is SpellFilterRequest {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  if (record.type === "catalog") return Array.isArray(record.spells);
  if (record.type === "filter") {
    return (
      typeof record.requestId === "number" && !!record.filters && typeof record.filters === "object"
    );
  }
  return false;
}

self.onmessage = (event: MessageEvent<unknown>) => {
  if (!isRequest(event.data)) return;
  if (event.data.type === "catalog") {
    spells = event.data.spells;
    return;
  }
  const filters: SpellFilters = event.data.filters;
  const response: SpellFilterResponse = {
    type: "result",
    requestId: event.data.requestId,
    keys: filterSpells(spells, filters).map((spell) => spellKey(spell)),
  };
  self.postMessage(response);
};
