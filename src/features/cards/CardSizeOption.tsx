import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { CARD_SIZES, type CardSizeId } from "@/lib/cards/appearance";
import { LANGUAGE_OPTIONS } from "@/lib/languages";

const MM_PER_INCH = 25.4;

export function CardSizeOption({
  id,
  align = "center",
}: {
  id: CardSizeId;
  align?: "center" | "start";
}) {
  const { t, i18n } = useTranslation("cards");
  const spec = CARD_SIZES[id];
  const locale =
    LANGUAGE_OPTIONS.find((option) => option.value === i18n.language)?.htmlLang ?? i18n.language;
  const inches = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const millimeters = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  return (
    <span
      className={cn(
        "flex flex-col gap-0.5 leading-tight",
        align === "center" ? "items-center" : "items-start",
      )}
    >
      <span>{t(`size_${id}`)}</span>
      <span className="text-[10px] font-normal opacity-80">
        {t("sizeInches", {
          width: inches.format(spec.widthIn),
          height: inches.format(spec.heightIn),
        })}
      </span>
      <span className="text-[10px] font-normal opacity-80">
        {t("sizeMillimeters", {
          width: millimeters.format(spec.widthIn * MM_PER_INCH),
          height: millimeters.format(spec.heightIn * MM_PER_INCH),
        })}
      </span>
    </span>
  );
}
