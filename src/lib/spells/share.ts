import { customTypeFromNumbers } from "@/lib/cards/appearance";
import { defaultAppearance, isCardFont, type CardAppearance } from "@/lib/spells/appearance";
import { isCardFace, isScrollPrice } from "@/lib/spells/scrollPrice";
import { parseSpellKey, spellKey, type Spell } from "@/lib/spells/types";

const SHARE_SEPARATOR = "\n";

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function base64UrlToBytes(value: string): Uint8Array {
  const padded =
    value.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export async function encodeShareNames(keys: readonly string[]): Promise<string> {
  const names = keys.map((key) => {
    const parsed = parseSpellKey(key);
    return parsed.edition === "2014" ? parsed.name : `${parsed.edition}:${parsed.name}`;
  });
  const input = new TextEncoder().encode(names.join(SHARE_SEPARATOR));
  const stream = new Blob([input]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return bytesToBase64Url(bytes);
}

export async function decodeShareNames(encoded: string): Promise<string[]> {
  const bytes = base64UrlToBytes(encoded);
  const stream = new Blob([new Uint8Array(bytes)])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  const text = await new Response(stream).text();
  return text
    .split(SHARE_SEPARATOR)
    .map((name) => name.trim())
    .filter(Boolean)
    .map((token) => {
      const editionSplit = token.indexOf(":");
      if (editionSplit > 0) {
        const edition = token.slice(0, editionSplit);
        const name = token.slice(editionSplit + 1);
        if (edition === "2024" || edition === "unknown") {
          return spellKey({ edition, name });
        }
      }
      return spellKey({ edition: "2014", name: token });
    });
}

type ShareAppearance = Pick<
  CardAppearance,
  "size" | "font" | "fontSize" | "colorMode" | "overflow"
> & {
  backs: boolean;
};

export function appearanceShareParams(appearance: CardAppearance): URLSearchParams {
  const defaults = defaultAppearance();
  const params = new URLSearchParams();
  if (appearance.size !== defaults.size) params.set("size", appearance.size);
  if (appearance.font !== defaults.font) params.set("face", appearance.font);
  if (appearance.fontSize !== defaults.fontSize) params.set("font", appearance.fontSize);
  if (appearance.fontSize === "custom") {
    const type = appearance.customType;
    params.set(
      "pts",
      [
        type.namePt,
        type.schoolPt,
        type.statsPt,
        type.bodyPt,
        type.higherPt,
        type.footerPt,
        type.lineHeight,
      ].join(","),
    );
    if (appearance.scaleTogether !== defaults.scaleTogether) {
      params.set("scale", appearance.scaleTogether ? "1" : "0");
    }
  }
  if (appearance.colorMode !== defaults.colorMode) params.set("color", appearance.colorMode);
  if (appearance.overflow !== defaults.overflow) params.set("long", appearance.overflow);
  if (appearance.back.enabled) params.set("backs", "1");
  if (appearance.cardFace !== defaults.cardFace) params.set("card", appearance.cardFace);
  if (appearance.scrollPrice !== defaults.scrollPrice) params.set("price", appearance.scrollPrice);
  return params;
}

export function applyAppearanceParams(
  appearance: CardAppearance,
  params: URLSearchParams,
): CardAppearance {
  const next = { ...appearance, layout: { ...appearance.layout }, back: { ...appearance.back } };
  const size = params.get("size");
  const face = params.get("face");
  const font = params.get("font");
  const color = params.get("color");
  const long = params.get("long");
  if (
    size === "poker" ||
    size === "bridge" ||
    size === "max6" ||
    size === "max6w" ||
    size === "tarot" ||
    size === "a7" ||
    size === "index" ||
    size === "max4" ||
    size === "large"
  ) {
    next.size = size;
  }
  if (isCardFont(face)) next.font = face;
  if (font === "small" || font === "medium" || font === "large" || font === "custom") {
    next.fontSize = font;
  }
  if (font === "custom") {
    const pts = params.get("pts");
    if (pts) {
      const customType = customTypeFromNumbers(
        pts.split(",").map((item) => Number(item)),
        next.customType,
      );
      if (customType) next.customType = customType;
    }
    const scale = params.get("scale");
    if (scale === "0" || scale === "1") next.scaleTogether = scale === "1";
  }
  if (
    color === "school" ||
    color === "level" ||
    color === "class" ||
    color === "mono" ||
    color === "greyscale" ||
    color === "bw"
  ) {
    next.colorMode = color;
  }
  if (long === "truncate" || long === "split") next.overflow = long;
  if (params.get("backs") === "1") next.back.enabled = true;
  const card = params.get("card");
  if (isCardFace(card)) next.cardFace = card;
  const price = params.get("price");
  if (isScrollPrice(price)) next.scrollPrice = price;
  return next;
}

export function sharePath(encodedNames: string, appearance: CardAppearance): string {
  const params = appearanceShareParams(appearance);
  params.set("s", encodedNames);
  const query = params.toString();
  return query ? `/spells?${query}` : "/spells";
}

export function spellsToExport(spells: readonly Spell[]): string {
  return JSON.stringify(spells, null, 2);
}

export type ShareAppearanceFields = ShareAppearance;
