import { describe, expect, test } from "vite-plus/test";

import { classFeaturesFrom } from "./catalog";

const rawClasses = [
  {
    id: "fighter",
    name: "Fighter",
    features: [{ name: "Second Wind", level: 1 }],
    subclasses: [
      {
        id: "champion",
        name: "Champion",
        features: [{ name: "Improved Critical", level: 3 }],
      },
    ],
  },
];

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
