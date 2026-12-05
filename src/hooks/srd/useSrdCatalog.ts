import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { classFeaturesFrom } from "@/lib/classFeatures/catalog";
import {
  classOptionsFrom,
  fightingStylesFromFeats,
  mergeClassOptions,
} from "@/lib/classOptions/catalog";
import { featsFrom } from "@/lib/feats/catalog";
import { monstersFrom } from "@/lib/monsters/catalog";
import { fetchSrdJson, SRD_FRESH_MS } from "@/lib/srd/fetchJson";
import { spellsFrom } from "@/lib/spells/catalog";
import { weaponsFrom } from "@/lib/weapons/catalog";
import { readItemPrices } from "@/lib/weapons/price";

function useSrdFile<T>(file: string, parse: (raw: unknown) => T) {
  return useQuery({
    queryKey: ["srd", "json", file],
    queryFn: () => fetchSrdJson(file),
    select: parse,
    staleTime: SRD_FRESH_MS,
    gcTime: SRD_FRESH_MS,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

export function useSrdSpells() {
  return useSrdFile("spells.json", spellsFrom);
}

export function useSrdClassFeatures() {
  return useSrdFile("classes.json", classFeaturesFrom);
}

export function useSrdFeats() {
  return useSrdFile("feats.json", featsFrom);
}

export function useSrdMonsters() {
  return useSrdFile("monsters.json", monstersFrom);
}

export function useSrdWeapons() {
  return useSrdFile("magic-items.json", weaponsFrom);
}

export function useSrdItemPrices() {
  return useSrdFile("item-prices.json", readItemPrices);
}

export function useSrdClassOptions() {
  const classesQuery = useSrdFile("classes.json", classOptionsFrom);
  const featsQuery = useSrdFeats();
  const data = useMemo(() => {
    if (!classesQuery.data || !featsQuery.data) return undefined;
    return mergeClassOptions(classesQuery.data, fightingStylesFromFeats(featsQuery.data));
  }, [classesQuery.data, featsQuery.data]);
  return {
    data,
    isPending: classesQuery.isPending || featsQuery.isPending,
    isError: classesQuery.isError || featsQuery.isError,
    error: classesQuery.error ?? featsQuery.error,
    refetch: () => Promise.all([classesQuery.refetch(), featsQuery.refetch()]),
  };
}
