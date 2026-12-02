import { describe, expect, test } from "vite-plus/test";

import rawClasses from "@/jsons/classes.json" with { type: "json" };

import { classFeaturesFrom } from "./catalog";

describe("class feature catalog", () => {
  test("gives every feature a unique key, including subclass features", () => {
    const features = classFeaturesFrom(rawClasses);
    const ids = features.map((feature) => feature.id);
    expect(features.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    expect(features.some((feature) => feature.subclassId === "")).toBe(true);
    expect(features.some((feature) => feature.subclassId !== "")).toBe(true);
  });
});
