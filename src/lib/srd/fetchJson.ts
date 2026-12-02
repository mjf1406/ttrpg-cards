import { readViteEnv } from "@/lib/runtimeEnv";

/** One user keeps a file this long before the browser downloads it again. */
export const SRD_FRESH_MS = 7 * 24 * 60 * 60 * 1000;

const CACHE_NAME = "srd-json-v1";

export function srdFileUrl(file: string): string {
  const base = readViteEnv("VITE_SRD_DATA_URL");
  if (!base) {
    throw new Error("VITE_SRD_DATA_URL is not set");
  }
  return `${base.replace(/\/$/, "")}/${file}`;
}

function isFresh(response: Response, now: number): boolean {
  const at = Number(response.headers.get("x-cached-at"));
  return Number.isFinite(at) && now - at < SRD_FRESH_MS;
}

async function openCache(): Promise<Cache | null> {
  if (typeof caches === "undefined") return null;
  try {
    return await caches.open(CACHE_NAME);
  } catch {
    return null;
  }
}

/**
 * Download one SRD JSON file.
 * A fresh Cache Storage copy is returned with no network call.
 * A failed download returns the old copy when one exists.
 */
export async function fetchSrdJson(file: string): Promise<unknown> {
  const url = srdFileUrl(file);
  const cache = await openCache();
  const hit = cache ? await cache.match(url) : undefined;
  const now = Date.now();
  if (hit && isFresh(hit, now)) {
    return hit.json();
  }

  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`SRD fetch failed (${response.status})`);
    }
    const body = await response.arrayBuffer();
    if (cache) {
      await cache.put(
        url,
        new Response(body, {
          headers: {
            "Content-Type": "application/json",
            "x-cached-at": String(now),
          },
        }),
      );
    }
    return JSON.parse(new TextDecoder().decode(body)) as unknown;
  } catch (error) {
    if (hit) return hit.json();
    throw error;
  }
}
