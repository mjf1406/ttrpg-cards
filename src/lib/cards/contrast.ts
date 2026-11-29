function channel(value: number): number {
  const amount = value / 255;
  return amount <= 0.04045 ? amount / 12.92 : ((amount + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const body = hex.trim().replace("#", "");
  const full =
    body.length === 3
      ? body
          .split("")
          .map((part) => part + part)
          .join("")
      : body;
  const red = Number.parseInt(full.slice(0, 2), 16);
  const green = Number.parseInt(full.slice(2, 4), 16);
  const blue = Number.parseInt(full.slice(4, 6), 16);
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

function parseHex(hex: string): [number, number, number] {
  const body = hex.trim().replace("#", "");
  return [
    Number.parseInt(body.slice(0, 2), 16),
    Number.parseInt(body.slice(2, 4), 16),
    Number.parseInt(body.slice(4, 6), 16),
  ];
}

export function mixHex(from: string, to: string, amount: number): string {
  const [red, green, blue] = parseHex(from);
  const [toRed, toGreen, toBlue] = parseHex(to);
  const channel = (start: number, end: number) =>
    Math.round(start + (end - start) * amount)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(red, toRed)}${channel(green, toGreen)}${channel(blue, toBlue)}`;
}

/** Pull a game color a step so it sits on a dark page. */
export function easeForDark(hex: string): string {
  const luminance = relativeLuminance(hex);
  if (luminance > 0.75) return mixHex(hex, "#d0d0d0", 0.55);
  if (luminance > 0.3) return mixHex(hex, "#141414", 0.18);
  return mixHex(hex, "#ffffff", 0.22);
}

export function fillChrome(hex: string): {
  ink: string;
  edge: string;
  markFill: string;
  border: string;
} {
  const luminance = relativeLuminance(hex);
  const darkInk = luminance > 0.25;
  const nearWhite = luminance > 0.75;
  return {
    ink: darkInk ? "#1c1917" : "#ffffff",
    edge: nearWhite ? "#d6d3d1" : "transparent",
    markFill: darkInk ? "rgb(0 0 0 / 0.12)" : "rgb(255 255 255 / 0.18)",
    border: nearWhite ? "#d6d3d1" : hex,
  };
}
