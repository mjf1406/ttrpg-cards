import { useTranslation } from "react-i18next";

import { CardFrame } from "@/features/cards/CardFrame";
import { rarityAccents, type WeaponAppearance } from "@/lib/weapons/appearance";
import { itemPrice, type ItemPriceTable } from "@/lib/weapons/price";
import { RARITY_MARK_KEYS, primaryRarity, type MagicWeapon } from "@/lib/weapons/types";

function accents(
  weapon: MagicWeapon,
  appearance: WeaponAppearance,
): { accent: string; pair?: { light: string; dark: string } } {
  if (appearance.colorMode === "bw") return { accent: "#111111" };
  if (appearance.colorMode === "greyscale") return { accent: "#4b5563" };
  if (appearance.colorMode === "mono") return { accent: appearance.monoColor };
  const rarity = primaryRarity(weapon.rarity);
  if (!rarity) return { accent: "#334155" };
  const pair = rarityAccents(rarity, appearance.rarityColors[rarity]);
  return { accent: pair.light, pair };
}

export function WeaponCard({
  weapon,
  appearance,
  bodyHtml,
  extraHtml,
  part,
  parts,
  face,
  prices,
}: {
  weapon: MagicWeapon;
  appearance: WeaponAppearance;
  bodyHtml: string;
  extraHtml: string;
  part: number;
  parts: number;
  face: "front" | "back";
  prices: ItemPriceTable;
}) {
  const { t } = useTranslation("weapons");
  const paint = accents(weapon, appearance);
  const rarity = primaryRarity(weapon.rarity);
  const rarityLabel = rarity ? t(`rarity_${rarity.replaceAll(" ", "")}`) : weapon.rarity;
  const letter = rarity ? t(RARITY_MARK_KEYS[rarity]) : "";
  const subtitle = appearance.layout.showType ? weapon.typeLine : "";
  const bandWord = t(`band_${weapon.priceBand}`).toLocaleLowerCase();
  const footerParts = [
    weapon.attunement,
    appearance.layout.showRarity ? `${rarityLabel.toLocaleUpperCase()}, ${bandWord}` : "",
    itemPrice(
      weapon,
      appearance.priceMode,
      { gp: t("priceGp"), priceless: t("pricePriceless") },
      prices,
    ),
  ].filter((part) => part);
  return (
    <CardFrame
      appearance={appearance}
      accent={paint.accent}
      accentPair={paint.pair}
      name={weapon.name}
      subtitle={subtitle}
      badge={appearance.layout.showRarity && letter ? letter : undefined}
      badgeTitle={appearance.layout.showRarity ? rarityLabel : undefined}
      showName={appearance.layout.showName}
      showSubtitle={appearance.layout.showType && Boolean(subtitle)}
      showBadge={appearance.layout.showRarity && Boolean(letter)}
      showStats={appearance.layout.showStats}
      showBody={appearance.layout.showDescription}
      showExtra={Boolean(extraHtml)}
      headerRows={3}
      marks={{
        top: {
          label: t(`bandMark_${weapon.priceBand}`),
          title: t(`band_${weapon.priceBand}`),
          className: weapon.priceBand === "minor" ? "spell-mark-minor" : undefined,
        },
        bottom: weapon.attunement
          ? { label: t("attuneMark"), title: weapon.attunement }
          : undefined,
      }}
      bodyHtml={bodyHtml}
      extraHtml={extraHtml}
      footerLeft={footerParts.join(" · ")}
      footerRight={appearance.layout.footerText}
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
