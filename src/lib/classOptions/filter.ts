import { isRecord } from "@/lib/cards/appearance";
import { storedChoice, storedText } from "@/lib/cards/storedFilters";
import { OPTION_GROUPS, type ClassOption } from "@/lib/classOptions/types";

export type OptionFilters = {
  query: string;
  group: string;
};

export function defaultOptionFilters(): OptionFilters {
  return { query: "", group: "" };
}

export function normalizeOptionFilters(value: unknown): OptionFilters | null {
  if (!isRecord(value)) return null;
  return {
    query: storedText(value.query),
    group: storedChoice(value.group, OPTION_GROUPS),
  };
}

export function optionMatches(option: ClassOption, filters: OptionFilters): boolean {
  const query = filters.query.trim().toLowerCase();
  if (query && !option.name.toLowerCase().includes(query)) return false;
  if (filters.group && option.group !== filters.group) return false;
  return true;
}

export function filterOptions(
  options: readonly ClassOption[],
  filters: OptionFilters,
): ClassOption[] {
  return options.filter((option) => optionMatches(option, filters));
}
