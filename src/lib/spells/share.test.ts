import { describe, expect, test } from "vite-plus/test";

import { defaultAppearance } from "@/lib/spells/appearance";
import {
  appearanceShareParams,
  applyAppearanceParams,
  decodeShareNames,
  encodeShareNames,
  sharePath,
} from "@/lib/spells/share";
import { spellKey } from "@/lib/spells/types";

describe("share links", () => {
  test("round-trips 2014 names and tagged later editions", async () => {
    const keys = [
      spellKey({ edition: "2014", name: "Fire Bolt" }),
      spellKey({ edition: "2024", name: "Fire Bolt" }),
      spellKey({ edition: "unknown", name: "Homebrew Spark" }),
    ];
    const encoded = await encodeShareNames(keys);
    expect(encoded.length).toBeGreaterThan(0);
    expect(await decodeShareNames(encoded)).toEqual(keys);
  });

  test("default appearance is not required to encode names", () => {
    expect(defaultAppearance().size).toBe("poker");
  });

  test("share links open the spells page", () => {
    const path = sharePath("abc", defaultAppearance());
    expect(path.startsWith("/spells?")).toBe(true);
    expect(path).toContain("s=abc");
  });

  test("custom sizes survive a share link", () => {
    const base = defaultAppearance();
    const appearance = {
      ...base,
      fontSize: "custom" as const,
      scaleTogether: false,
      customType: { ...base.customType, namePt: 18, bodyPt: 13 },
    };
    const next = applyAppearanceParams(base, appearanceShareParams(appearance));
    expect(next.fontSize).toBe("custom");
    expect(next.scaleTogether).toBe(false);
    expect(next.customType.namePt).toBe(18);
    expect(next.customType.bodyPt).toBe(13);
    expect(next.customType.lineHeight).toBe(base.customType.lineHeight);
  });

  test("scroll settings survive a share link", () => {
    const base = defaultAppearance();
    const appearance = { ...base, cardFace: "scroll" as const, scrollPrice: "homebrew" as const };
    const next = applyAppearanceParams(base, appearanceShareParams(appearance));
    expect(next.cardFace).toBe("scroll");
    expect(next.scrollPrice).toBe("homebrew");
    expect(appearanceShareParams(base).has("card")).toBe(false);
    expect(appearanceShareParams(base).has("price")).toBe(false);
  });
});
