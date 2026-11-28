import { useTranslation } from "react-i18next";

import { CardFrame } from "@/features/cards/CardFrame";
import type { FeatureAppearance } from "@/lib/classFeatures/appearance";
import { isFeatureClass, type ClassFeature } from "@/lib/classFeatures/types";

function accent(feature: ClassFeature, appearance: FeatureAppearance): string {
  if (appearance.colorMode === "bw") return "#111111";
  if (appearance.colorMode === "greyscale") {
    const shade = 70 + Math.min(feature.level, 20) * 8;
    return `rgb(${shade} ${shade} ${shade})`;
  }
  if (appearance.colorMode === "mono") return appearance.monoColor;
  if (isFeatureClass(feature.className)) return appearance.classColors[feature.className];
  return "#334155";
}

export function FeatureCard({
  feature,
  appearance,
  bodyHtml,
  extraHtml,
  part,
  parts,
  face,
}: {
  feature: ClassFeature;
  appearance: FeatureAppearance;
  bodyHtml: string;
  extraHtml: string;
  part: number;
  parts: number;
  face: "front" | "back";
}) {
  const { t } = useTranslation("classFeatures");
  const subtitle = feature.subclassName
    ? `${feature.className} · ${feature.subclassName}`
    : feature.className;
  return (
    <CardFrame
      appearance={appearance}
      accent={accent(feature, appearance)}
      name={feature.name}
      subtitle={appearance.layout.showClass ? subtitle : t("levelValue", { level: feature.level })}
      badge={appearance.layout.showLevel ? String(feature.level) : undefined}
      showName={appearance.layout.showName}
      showSubtitle
      showBadge={appearance.layout.showLevel}
      showStats={false}
      showBody={appearance.layout.showDescription}
      showExtra={Boolean(extraHtml)}
      bodyHtml={bodyHtml}
      extraHtml={extraHtml}
      footerLeft={feature.className}
      footerRight={appearance.layout.footerText || feature.subclassName}
      part={part}
      parts={parts}
      face={face}
      backLines={[
        appearance.back.showInfo ? t("levelValue", { level: feature.level }) : "",
        appearance.back.showClass ? subtitle : "",
      ].filter(Boolean)}
    />
  );
}
