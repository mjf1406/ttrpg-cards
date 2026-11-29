import { useTranslation } from "react-i18next";

import { CardFrame } from "@/features/cards/CardFrame";
import type { FeatAppearance } from "@/lib/feats/appearance";
import { FEAT_CATEGORY_LABEL_KEYS, featLevel, isFeatCategory, type Feat } from "@/lib/feats/types";

function categoryLabel(category: string, translate: (key: string) => string): string {
  if (isFeatCategory(category)) return translate(FEAT_CATEGORY_LABEL_KEYS[category]);
  return category;
}

function accent(feat: Feat, appearance: FeatAppearance): string {
  if (appearance.colorMode === "bw") return "#111111";
  if (appearance.colorMode === "greyscale") return "#4b5563";
  if (appearance.colorMode === "mono") return appearance.monoColor;
  if (isFeatCategory(feat.category)) return appearance.categoryColors[feat.category];
  return "#334155";
}

export function FeatCard({
  feat,
  appearance,
  bodyHtml,
  extraHtml,
  part,
  parts,
  face,
}: {
  feat: Feat;
  appearance: FeatAppearance;
  bodyHtml: string;
  extraHtml: string;
  part: number;
  parts: number;
  face: "front" | "back";
}) {
  const { t } = useTranslation("feats");
  const category = categoryLabel(feat.category, t);
  const level = featLevel(feat);
  const showLevel = appearance.layout.showLevel && level !== null;
  return (
    <CardFrame
      appearance={appearance}
      accent={accent(feat, appearance)}
      name={feat.name}
      subtitle={category}
      badge={showLevel ? String(level) : undefined}
      showName={appearance.layout.showName}
      showSubtitle={appearance.layout.showCategory}
      showBadge={showLevel}
      showStats={appearance.layout.showStats}
      showBody={appearance.layout.showDescription}
      showExtra={Boolean(extraHtml)}
      stats={[
        { label: t("prerequisite"), value: feat.prerequisite },
        { label: t("repeatable"), value: feat.repeatable ? t("repeatableYes") : "" },
      ]}
      bodyHtml={bodyHtml}
      extraHtml={extraHtml}
      footerLeft={category}
      footerRight={appearance.layout.footerText}
      part={part}
      parts={parts}
      face={face}
      backLines={[
        appearance.back.showInfo ? feat.prerequisite : "",
        appearance.back.showClass ? category : "",
      ].filter(Boolean)}
    />
  );
}
