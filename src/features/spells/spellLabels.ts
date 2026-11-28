import { isSchool } from "@/lib/spells/appearance";

export function levelLabel(
  level: number,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  if (level <= 0) return t("cantrip");
  return t("levelOrdinal", { level });
}

export function schoolLabel(school: string, t: (key: string) => string): string {
  if (isSchool(school)) return t(`school_${school}`);
  return school;
}
