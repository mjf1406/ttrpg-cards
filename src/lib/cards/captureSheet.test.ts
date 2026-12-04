import { afterEach, describe, expect, test } from "vite-plus/test";

import { releaseBackTextSize } from "./captureSheet";

const SIZE_PROPS = ["width", "height", "inline-size", "block-size"] as const;

class FakeElement {
  classList: { contains: (name: string) => boolean };
  style: { removeProperty: (name: string) => void };
  readonly props = new Map<string, string>();

  constructor(className: string) {
    this.classList = {
      contains: (name) => className.split(" ").includes(name),
    };
    for (const name of SIZE_PROPS) this.props.set(name, "10px");
    this.props.set("font-size", "13pt");
    this.style = {
      removeProperty: (name) => {
        this.props.delete(name);
      },
    };
  }
}

const previousHtmlElement = globalThis.HTMLElement;

afterEach(() => {
  globalThis.HTMLElement = previousHtmlElement;
});

function installFakeElement(): void {
  globalThis.HTMLElement = FakeElement as unknown as typeof HTMLElement;
}

describe("releaseBackTextSize", () => {
  test("drops the measured box on a back name and a back line", () => {
    installFakeElement();
    const name = new FakeElement("spell-back-name");
    const line = new FakeElement("spell-back-line");

    releaseBackTextSize(name as unknown as Node);
    releaseBackTextSize(line as unknown as Node);

    for (const node of [name, line]) {
      for (const prop of SIZE_PROPS) expect(node.props.has(prop)).toBe(false);
      expect(node.props.get("font-size")).toBe("13pt");
    }
  });

  test("keeps the box on other elements", () => {
    installFakeElement();
    const card = new FakeElement("spell-card spell-card-back");

    releaseBackTextSize(card as unknown as Node);

    for (const prop of SIZE_PROPS) expect(card.props.get(prop)).toBe("10px");
    expect(card.props.get("font-size")).toBe("13pt");
  });
});
