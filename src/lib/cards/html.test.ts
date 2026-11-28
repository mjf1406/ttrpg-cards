import { describe, expect, test } from "vite-plus/test";

import { sliceHtml } from "./slice";
import { structuredTextToHtml } from "./html";

describe("structured card text", () => {
  test("turns plain text into HTML the slicer can split", () => {
    const html = structuredTextToHtml({
      description: "A short first line.\n\nA second line that can move to the next card.",
      entries: [{ name: "Charge", text: "Use this once each day." }],
    });
    expect(html.startsWith("<p>")).toBe(true);
    const slices = sliceHtml(html, "", (body) => body.length < 80, true);
    expect(slices.length).toBeGreaterThan(1);
    expect(slices.some((slice) => slice.bodyHtml.includes("Charge"))).toBe(true);
    expect(slices.at(-1)?.bodyHtml.includes("day")).toBe(true);
  });

  test("splits a tall table by row and keeps the header", () => {
    const rows = [1, 2, 3, 4, 5, 6]
      .map((n) => `<tr><td>${n}</td><td>Effect ${n} with enough words to fill a line</td></tr>`)
      .join("");
    const html = `<table><thead><tr><th>Roll</th><th>Effect</th></tr></thead><tbody>${rows}</tbody></table>`;
    const slices = sliceHtml(html, "", (body) => body.length < 280, true);
    expect(slices.length).toBeGreaterThan(1);
    expect(slices.every((slice) => slice.bodyHtml.includes("<table>"))).toBe(true);
    expect(slices.every((slice) => slice.bodyHtml.includes("<th>Roll</th>"))).toBe(true);
    expect(
      slices
        .flatMap((slice) => [...slice.bodyHtml.matchAll(/Effect \d/g)])
        .map((match) => match[0]),
    ).toEqual(["Effect 1", "Effect 2", "Effect 3", "Effect 4", "Effect 5", "Effect 6"]);
  });
});
