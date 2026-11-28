import { describe, expect, test } from "vite-plus/test";

import { bundledClassFeatures } from "./catalog";

describe("class feature catalog", () => {
  test("gives every feature a unique key, including subclass features", () => {
    const features = bundledClassFeatures();
    const ids = features.map((feature) => feature.id);
    expect(features.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    expect(features.some((feature) => feature.subclassId === "")).toBe(true);
    expect(features.some((feature) => feature.subclassId !== "")).toBe(true);
  });
});
