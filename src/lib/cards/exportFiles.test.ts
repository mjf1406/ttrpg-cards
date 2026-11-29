import { unzipSync } from "fflate";
import { describe, expect, test } from "vite-plus/test";

import { cardFileName, pageFileName, slugCardName, zipFileName, zipPngs } from "./exportFiles";

describe("export file names", () => {
  test("builds a slug and falls back when the name has no letters", () => {
    expect(slugCardName("Fireball!")).toBe("fireball");
    expect(slugCardName("  Mage Armor ")).toBe("mage-armor");
    expect(slugCardName("Éclair")).toBe("eclair");
    expect(slugCardName("ファイア・ボール")).toBe("ファイア-ボール");
    expect(slugCardName("???")).toBe("card");
  });

  test("names pages in print order", () => {
    expect(pageFileName(1, "front")).toBe("01-front.png");
    expect(pageFileName(2, "back")).toBe("02-back.png");
    expect(pageFileName(12, "front")).toBe("12-front.png");
  });

  test("names cards with a shared index for each face", () => {
    expect(cardFileName(1, "Fireball", 1, 1, "front")).toBe("001-fireball-front.png");
    expect(cardFileName(1, "Fireball", 1, 1, "back")).toBe("001-fireball-back.png");
    expect(cardFileName(2, "Fireball", 2, 3, "front")).toBe("002-fireball-2-front.png");
  });

  test("builds the zip name from the JSON download name", () => {
    expect(zipFileName("spells.json", "pages")).toBe("spells-pages.zip");
    expect(zipFileName("spells.json", "cards")).toBe("spells-cards.zip");
    expect(zipFileName("magic-items.json", "pages")).toBe("magic-items-pages.zip");
    expect(zipFileName(undefined, "cards")).toBe("cards-cards.zip");
  });

  test("stores png bytes under the given names", async () => {
    const front = new Uint8Array([1, 2, 3, 4]);
    const back = new Uint8Array([9, 8, 7]);
    const zipped = await zipPngs([
      { name: "01-front.png", bytes: front },
      { name: "02-back.png", bytes: back },
    ]);
    const opened = unzipSync(zipped);
    expect(opened["01-front.png"]).toEqual(front);
    expect(opened["02-back.png"]).toEqual(back);
  });
});
