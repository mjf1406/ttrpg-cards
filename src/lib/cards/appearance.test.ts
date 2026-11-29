import { describe, expect, test } from "vite-plus/test";

import {
  FONT_PRESETS,
  applyFontSize,
  defaultSharedAppearance,
  withTypeSize,
} from "@/lib/cards/appearance";

describe("custom type size", () => {
  test("new cards use Lexend and Small", () => {
    const appearance = defaultSharedAppearance();
    expect(appearance.font).toBe("lexend");
    expect(appearance.fontSize).toBe("small");
    expect(appearance.scaleTogether).toBe(true);
  });

  test("scale together multiplies every point size by the same ratio", () => {
    const next = withTypeSize(FONT_PRESETS.small, "bodyPt", 13, true);
    expect(next.bodyPt).toBe(13);
    expect(next.namePt).toBe(18);
    expect(next.schoolPt).toBe(13);
    expect(next.statsPt).toBe(13);
    expect(next.higherPt).toBe(12);
    expect(next.footerPt).toBe(11);
    expect(next.lineHeight).toBe(FONT_PRESETS.small.lineHeight);
  });

  test("scale off changes only the edited field", () => {
    const next = withTypeSize(FONT_PRESETS.small, "bodyPt", 13, false);
    expect(next.bodyPt).toBe(13);
    expect(next.namePt).toBe(FONT_PRESETS.small.namePt);
    expect(next.schoolPt).toBe(FONT_PRESETS.small.schoolPt);
    expect(next.statsPt).toBe(FONT_PRESETS.small.statsPt);
    expect(next.higherPt).toBe(FONT_PRESETS.small.higherPt);
    expect(next.footerPt).toBe(FONT_PRESETS.small.footerPt);
    expect(next.lineHeight).toBe(FONT_PRESETS.small.lineHeight);
  });

  test("custom copies the sizes on screen", () => {
    const appearance = applyFontSize({ ...defaultSharedAppearance(), fontSize: "large" }, "custom");
    expect(appearance.fontSize).toBe("custom");
    expect(appearance.customType).toEqual(FONT_PRESETS.large);
    expect(appearance.layout.bodyPt).toBeNull();
  });
});
