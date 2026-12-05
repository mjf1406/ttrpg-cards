import { useTranslation } from "react-i18next";

import { CardFrame } from "@/features/cards/CardFrame";
import type { OptionAppearance } from "@/lib/classOptions/appearance";
import { OPTION_GROUP_LABEL_KEYS, optionLevel, type ClassOption } from "@/lib/classOptions/types";

function groupLabel(group: ClassOption["group"], translate: (key: string) => string): string {
  return translate(OPTION_GROUP_LABEL_KEYS[group]);
}

function accent(option: ClassOption, appearance: OptionAppearance): string {
  if (appearance.colorMode === "bw") return "#111111";
  if (appearance.colorMode === "greyscale") return "#4b5563";
  if (appearance.colorMode === "mono") return appearance.monoColor;
  return appearance.groupColors[option.group];
}

export function ClassOptionCard({
  option,
  appearance,
  bodyHtml,
  extraHtml,
  part,
  parts,
  face,
}: {
  option: ClassOption;
  appearance: OptionAppearance;
  bodyHtml: string;
  extraHtml: string;
  part: number;
  parts: number;
  face: "front" | "back";
}) {
  const { t } = useTranslation("classOptions");
  const group = groupLabel(option.group, t);
  const level = optionLevel(option);
  const showLevel = appearance.layout.showLevel && level !== null;
  const detail = option.prerequisite || option.cost;
  return (
    <CardFrame
      appearance={appearance}
      accent={accent(option, appearance)}
      name={option.name}
      subtitle={group}
      badge={showLevel ? String(level) : undefined}
      showName={appearance.layout.showName}
      showSubtitle={appearance.layout.showGroup}
      showBadge={showLevel}
      showStats={appearance.layout.showStats}
      showBody={appearance.layout.showDescription}
      showExtra={Boolean(extraHtml)}
      stats={[
        { label: t("prerequisite"), value: option.prerequisite },
        { label: t("cost"), value: option.cost },
        { label: t("repeatable"), value: option.repeatable ? t("repeatableYes") : "" },
      ]}
      bodyHtml={bodyHtml}
      extraHtml={extraHtml}
      footerLeft={group}
      footerRight={appearance.layout.footerText}
      part={part}
      parts={parts}
      face={face}
      backLines={[
        appearance.back.showInfo ? detail : "",
        appearance.back.showClass ? group : "",
      ].filter(Boolean)}
    />
  );
}
