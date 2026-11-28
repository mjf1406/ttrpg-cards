import { describe, expect, test } from "vite-plus/test";

import { defaultAppearance } from "@/lib/spells/appearance";
import { decodeShareNames, encodeShareNames, sharePath } from "@/lib/spells/share";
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
});
