import { describe, expect, test } from "vite-plus/test";

import { visibleIconCount } from "@/features/cards/toolbarChoices";

describe("visibleIconCount", () => {
  test("keeps every icon when the row fits", () => {
    expect(visibleIconCount([20, 20, 20], 20, 8, 100)).toBe(3);
  });

  test("keeps the leading icons and reserves the more button", () => {
    expect(visibleIconCount([20, 20, 20], 20, 8, 48)).toBe(1);
  });

  test("returns zero when only the more button fits", () => {
    expect(visibleIconCount([50, 50], 20, 8, 30)).toBe(0);
  });
});
