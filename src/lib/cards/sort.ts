export function sortKnownKeys<T>(
  keys: readonly string[],
  byKey: ReadonlyMap<string, T>,
  compare: (left: T, right: T) => number,
): string[] {
  const known: string[] = [];
  const missing: string[] = [];
  for (const key of keys) {
    if (byKey.has(key)) known.push(key);
    else missing.push(key);
  }
  known.sort((leftKey, rightKey) => {
    const left = byKey.get(leftKey);
    const right = byKey.get(rightKey);
    if (!left || !right) return 0;
    return compare(left, right);
  });
  return [...known, ...missing];
}

export function compareText(left: string, right: string, locale: string): number {
  return left.localeCompare(right, locale, { numeric: true, sensitivity: "base" });
}
