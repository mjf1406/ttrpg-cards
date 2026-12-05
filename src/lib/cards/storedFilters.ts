/** Read one JSON value from localStorage. Bad data returns the fallback. */
export function readStoredJson<T>(
  key: string,
  fallback: () => T,
  normalize: (value: unknown) => T | null,
): T {
  if (typeof localStorage === "undefined") return fallback();
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    const next = normalize(JSON.parse(raw) as unknown);
    return next ?? fallback();
  } catch {
    return fallback();
  }
}

/** Save one JSON value. A full or blocked store leaves the open tab unchanged. */
export function writeStoredJson(key: string, value: unknown): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The open tab still keeps the value in memory.
  }
}

export function storedText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function storedChoice<T extends string>(value: unknown, allowed: readonly T[]): T | "" {
  if (typeof value !== "string" || value === "") return "";
  return (allowed as readonly string[]).includes(value) ? (value as T) : "";
}
