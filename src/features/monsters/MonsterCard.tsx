import { useTranslation } from "react-i18next";

import { CardFrame } from "@/features/cards/CardFrame";
import type { MonsterAppearance } from "@/lib/monsters/appearance";
import {
  CREATURE_TYPE_LABEL_KEYS,
  formatHitPoints,
  isCreatureType,
  monsterSubtitle,
  type Monster,
} from "@/lib/monsters/types";

function typeLabel(type: string, translate: (key: string) => string): string {
  if (isCreatureType(type)) return translate(CREATURE_TYPE_LABEL_KEYS[type]);
  return type;
}

function accent(monster: Monster, appearance: MonsterAppearance): string {
  if (appearance.colorMode === "bw") return "#111111";
  if (appearance.colorMode === "greyscale") return "#4b5563";
  if (appearance.colorMode === "mono") return appearance.monoColor;
  if (isCreatureType(monster.type)) return appearance.typeColors[monster.type];
  return "#334155";
}

export function MonsterCard({
  monster,
  appearance,
  bodyHtml,
  extraHtml,
  part,
  parts,
  face,
}: {
  monster: Monster;
  appearance: MonsterAppearance;
  bodyHtml: string;
  extraHtml: string;
  part: number;
  parts: number;
  face: "front" | "back";
}) {
  const { t } = useTranslation("monsters");
  const typeText = typeLabel(monster.type, t);
  const subtitle = monsterSubtitle(monster, typeText);
  return (
    <CardFrame
      appearance={appearance}
      accent={accent(monster, appearance)}
      name={monster.name}
      subtitle={subtitle}
      badge={appearance.layout.showCr ? monster.cr : undefined}
      showName={appearance.layout.showName}
      showSubtitle={appearance.layout.showType}
      showBadge={appearance.layout.showCr}
      showStats={appearance.layout.showStats}
      showBody={appearance.layout.showDescription}
      showExtra={Boolean(extraHtml)}
      stats={[
        { label: t("ac"), value: monster.ac },
        { label: t("hp"), value: formatHitPoints(monster.hp) },
        { label: t("speed"), value: monster.speed },
        { label: t("initiative"), value: monster.initiative },
      ]}
      bodyHtml={bodyHtml}
      extraHtml={extraHtml}
      footerLeft={typeText}
      footerRight={appearance.layout.footerText}
      part={part}
      parts={parts}
      face={face}
      backLines={[
        appearance.back.showInfo && monster.cr ? t("crValue", { cr: monster.cr }) : "",
        appearance.back.showClass ? subtitle : "",
      ].filter(Boolean)}
    />
  );
}
