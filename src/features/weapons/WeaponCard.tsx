import { useTranslation } from "react-i18next";

import { CardFrame } from "@/features/cards/CardFrame";
import type { WeaponAppearance } from "@/lib/weapons/appearance";
import {
  CATEGORY_LABEL_KEYS,
  isItemCategory,
  primaryRarity,
  type MagicWeapon,
} from "@/lib/weapons/types";

function accent(weapon: MagicWeapon, appearance: WeaponAppearance): string {
  if (appearance.colorMode === "bw") return "#111111";
  if (appearance.colorMode === "greyscale") return "#4b5563";
  if (appearance.colorMode === "mono") return appearance.monoColor;
  const rarity = primaryRarity(weapon.rarity);
  if (rarity) return appearance.rarityColors[rarity];
  return "#334155";
}

export function WeaponCard({
  weapon,
  appearance,
  bodyHtml,
  extraHtml,
  part,
  parts,
  face,
}: {
  weapon: MagicWeapon;
  appearance: WeaponAppearance;
  bodyHtml: string;
  extraHtml: string;
  part: number;
  parts: number;
  face: "front" | "back";
}) {
  const { t } = useTranslation("weapons");
  const rarity = primaryRarity(weapon.rarity);
  const rarityLabel = rarity ? t(`rarity_${rarity.replaceAll(" ", "")}`) : weapon.rarity;
  return (
    <CardFrame
      appearance={appearance}
      accent={accent(weapon, appearance)}
      name={weapon.name}
      subtitle={appearance.layout.showType ? weapon.typeLine : rarityLabel}
      badge={appearance.layout.showRarity ? rarityLabel : undefined}
      showName={appearance.layout.showName}
      showSubtitle={appearance.layout.showType || appearance.layout.showRarity}
      showBadge={appearance.layout.showRarity}
      showStats={appearance.layout.showStats}
      showBody={appearance.layout.showDescription}
      showExtra={Boolean(extraHtml)}
      stats={[
        {
          label: t("category"),
          value: isItemCategory(weapon.category)
            ? t(CATEGORY_LABEL_KEYS[weapon.category])
            : weapon.category,
        },
        { label: t("attunement"), value: weapon.attunement ?? t("noAttunement") },
      ]}
      bodyHtml={bodyHtml}
      extraHtml={extraHtml}
      footerLeft={appearance.layout.footerText}
      footerRight=""
      part={part}
      parts={parts}
      face={face}
      backLines={[
        appearance.back.showInfo ? weapon.typeLine : "",
        appearance.back.showClass ? rarityLabel : "",
      ].filter(Boolean)}
    />
  );
}
