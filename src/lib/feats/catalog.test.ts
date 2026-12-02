import { describe, expect, test } from "vite-plus/test";

import rawFeats from "@/jsons/feats.json" with { type: "json" };

import { featsFrom, normalizeFeat } from "./catalog";
import { featLevel, isFeatCategory } from "./types";

describe("feat catalog", () => {
  test("keeps every named row from the feat file", () => {
    const feats = featsFrom(rawFeats);
    expect(feats.length).toBe(rawFeats.length);
    expect(new Set(feats.map((feat) => feat.id)).size).toBe(feats.length);
    expect(feats.every((feat) => isFeatCategory(feat.category))).toBe(true);
    expect(feats.some((feat) => feat.repeatable)).toBe(true);
    const alert = feats.find((feat) => feat.id === "alert");
    expect(alert?.benefits.length).toBeGreaterThan(0);
  });

  test("drops a row with no name", () => {
    expect(normalizeFeat({ id: "lost", name: "  " })).toBeNull();
  });

  test("reads the level mark from the prerequisite", () => {
    const feats = featsFrom(rawFeats);
    const byId = (id: string) => feats.find((feat) => feat.id === id)!;
    expect(featLevel(byId("alert"))).toBe(1);
    expect(featLevel(byId("ability-score-improvement"))).toBe(4);
    expect(featLevel(byId("grappler"))).toBe(4);
    expect(featLevel(byId("archery"))).toBeNull();
    expect(featLevel(byId("boon-of-combat-prowess"))).toBe(19);
  });
});
