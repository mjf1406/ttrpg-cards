import type { CSSProperties } from "react";
import { ScrollIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { CardBackOrnament } from "@/features/cards/CardBackOrnament";
import { inkForColor } from "@/lib/cards/contrast";
import { cardLookClass, customLookVars } from "@/lib/cards/looks";
import {
  CARD_FONT_STACK,
  CARD_SIZES,
  isClassName,
  isSchool,
  metricsFor,
  type CardAppearance,
} from "@/lib/spells/appearance";
import {
  homebrewScroll,
  rarityMessageKey,
  rawScroll,
  type ScrollPriceMode,
} from "@/lib/spells/scrollPrice";
import type { Spell } from "@/lib/spells/types";
import { levelLabel, schoolLabel } from "@/features/spells/spellLabels";

import "@/features/cards/cards.css";

type SpellCardProps = {
  spell: Spell;
  appearance: CardAppearance;
  bodyHtml: string;
  higherHtml: string;
  part?: number;
  parts?: number;
  face?: "front" | "back";
};

function gpText(value: number, unit: string): string {
  return `${value.toLocaleString("en-US")} ${unit}`;
}

function ScrollPrices({ level, mode }: { level: number; mode: ScrollPriceMode }) {
  const { t } = useTranslation("spells");
  const unit = t("priceGp");
  if (mode === "raw") {
    const row = rawScroll(level);
    if (!row) return null;
    const scribe =
      row.scribeDays === 1
        ? t("scrollScribeOne", { cost: gpText(row.scribeGp, unit) })
        : t("scrollScribeMany", { cost: gpText(row.scribeGp, unit), count: row.scribeDays });
    return (
      <table className="spell-scroll-table spell-scroll-table-raw">
        <colgroup>
          <col />
          <col />
          <col />
          <col />
        </colgroup>
        <tbody>
          <tr>
            <td>{t(rarityMessageKey(row.rarity))}</td>
            <td>{t("scrollDc", { dc: row.saveDc })}</td>
            <td>{t("scrollAttack", { bonus: row.attackBonus })}</td>
            <td>{t("scrollValue", { cost: gpText(row.valueGp, unit) })}</td>
          </tr>
          <tr>
            <td colSpan={4}>{scribe}</td>
          </tr>
        </tbody>
      </table>
    );
  }
  const row = homebrewScroll(level);
  if (!row) return null;
  return (
    <table className="spell-scroll-table">
      <tbody>
        <tr>
          <td>{t("scrollBuy", { cost: gpText(row.buyGp, unit) })}</td>
          <td>{t("scrollMake", { cost: gpText(row.makeGp, unit) })}</td>
        </tr>
        <tr>
          <td>{t("scrollService", { cost: gpText(row.serviceGp, unit) })}</td>
          <td>{t("scrollCustom", { cost: gpText(row.customGp, unit) })}</td>
        </tr>
        <tr>
          <td colSpan={2}>{t("scrollWork", { gp: unit })}</td>
        </tr>
      </tbody>
    </table>
  );
}

function accent(spell: Spell, appearance: CardAppearance): string {
  if (appearance.colorMode === "bw") return "#111111";
  if (appearance.colorMode === "greyscale") {
    const shade = 70 + spell.level * 16;
    return `rgb(${shade} ${shade} ${shade})`;
  }
  if (appearance.colorMode === "mono") return appearance.monoColor;
  if (appearance.colorMode === "level") {
    return appearance.levelColors[spell.level] ?? appearance.levelColors[0] ?? "#6b7280";
  }
  if (appearance.colorMode === "class") {
    const chosen =
      appearance.classColor && spell.classes.includes(appearance.classColor)
        ? appearance.classColor
        : spell.classes.find((name) => isClassName(name));
    if (chosen && isClassName(chosen)) return appearance.classColors[chosen];
    return "#6b7280";
  }
  if (isSchool(spell.school)) return appearance.schoolColors[spell.school];
  return "#334155";
}

export function SpellCard({
  spell,
  appearance,
  bodyHtml,
  higherHtml,
  part = 1,
  parts = 1,
  face = "front",
}: SpellCardProps) {
  const { t } = useTranslation("spells");
  const size = CARD_SIZES[appearance.size];
  const metrics = metricsFor(appearance);
  const layout = appearance.layout;
  const ink = appearance.colorMode === "bw" ? "#111111" : "#ffffff";
  const spellAccent = accent(spell, appearance);
  const lookClass = cardLookClass(appearance.look, appearance.colorPlace);
  const lookVars = appearance.look === "custom" ? customLookVars(appearance.customLook) : {};
  const style = {
    width: `${size.widthIn}in`,
    height: `${size.heightIn}in`,
    "--spell-accent": spellAccent,
    "--spell-ink": ink,
    "--mark-ink": inkForColor(spellAccent),
    "--spell-name": `${metrics.namePt}pt`,
    "--spell-school": `${metrics.schoolPt}pt`,
    "--spell-stats": `${metrics.statsPt}pt`,
    "--spell-body": `${metrics.bodyPt}pt`,
    "--spell-higher": `${metrics.higherPt}pt`,
    "--spell-footer": `${metrics.footerPt}pt`,
    "--spell-line": String(metrics.lineHeight),
    "--spell-ornament": `${appearance.back.ornamentSize}pt`,
    ...lookVars,
    fontFamily:
      face === "back"
        ? appearance.back.font === "serif"
          ? undefined
          : appearance.back.font
        : (CARD_FONT_STACK[appearance.font] ?? CARD_FONT_STACK.serif),
    fontWeight: face === "back" && appearance.back.bold ? 700 : undefined,
    fontStyle: face === "back" && appearance.back.italic ? "italic" : undefined,
    color: appearance.colorMode === "bw" && face === "front" ? "#111111" : undefined,
  } as CSSProperties;

  if (face === "back") {
    return (
      <article className={["spell-card", "spell-card-back", lookClass].join(" ")} style={style}>
        <CardBackOrnament back={appearance.back} />
        {appearance.back.showName ? <h3 className="spell-back-name">{spell.name}</h3> : null}
        {appearance.back.showInfo ? (
          <p className="spell-back-line">
            {levelLabel(spell.level, t)} · {schoolLabel(spell.school, t)}
          </p>
        ) : null}
        {appearance.back.showClass && spell.classes.length > 0 ? (
          <p className="spell-back-line">{spell.classes.join(", ")}</p>
        ) : null}
      </article>
    );
  }

  const schoolName = schoolLabel(spell.school, t);
  const schoolText = layout.showLevel ? schoolName : `${levelLabel(spell.level, t)} ${schoolName}`;
  const schoolOnBody = layout.showSchool || spell.ritual;
  const hasMarks = spell.concentration || spell.ritual;
  const isScroll = appearance.cardFace === "scroll";
  const cardClass = ["spell-card", lookClass, appearance.colorMode === "bw" ? "spell-card-bw" : ""]
    .filter(Boolean)
    .join(" ");
  const headerClass = [
    "spell-card-header",
    parts > 1 ? "has-part" : "",
    hasMarks ? "has-marks" : "",
    spell.ritual ? "has-ritual" : "",
    isScroll ? "has-scroll" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article className={cardClass} style={style}>
      <header className={headerClass}>
        {isScroll ? <ScrollIcon className="spell-scroll-icon" aria-hidden /> : null}
        <div className="spell-card-title-row">
          {layout.showName ? (
            <h3 className="spell-card-name">
              {spell.name}
              {isScroll ? <span className="spell-scroll-name"> {t("scrollNameMark")}</span> : null}
            </h3>
          ) : (
            <span className="spell-card-name" />
          )}
        </div>
        <div className={schoolOnBody ? "spell-school-line is-on-body" : "spell-school-line"}>
          {layout.showSchool ? (
            <span className="spell-school-name">
              {schoolText}
              {isScroll ? ` ${t("scrollSchoolMark")}` : ""}
            </span>
          ) : null}
        </div>
        {parts > 1 ? (
          <span className="spell-part">
            {part}/{parts}
          </span>
        ) : null}
        {spell.concentration ? (
          <span className="spell-mark spell-mark-conc" title={t("concentration")}>
            {t("concMark")}
          </span>
        ) : null}
        {spell.ritual ? (
          <span className="spell-mark-ritual">
            <span className="spell-mark" title={t("ritual")}>
              {t("ritualMark")}
            </span>
          </span>
        ) : null}
        {layout.showLevel ? <span className="spell-level">{spell.level}</span> : null}
      </header>
      <div className="spell-card-body">
        {part > 1 ? <p className="spell-continued">{t("continued")}</p> : null}
        {layout.showStats && part === 1 ? (
          <dl className="spell-stats">
            <div>
              <dt>{t("castShort")}</dt>
              <dd>{spell.castingTime}</dd>
            </div>
            <div>
              <dt>{t("range")}</dt>
              <dd>{spell.range}</dd>
            </div>
            <div>
              <dt>{t("compShort")}</dt>
              <dd>{spell.components}</dd>
            </div>
            <div>
              <dt>{t("durShort")}</dt>
              <dd>{spell.duration}</dd>
            </div>
          </dl>
        ) : null}
        {layout.showDescription ? (
          <div
            className={
              appearance.overflow === "truncate" ? "spell-copy spell-copy-clip" : "spell-copy"
            }
            dangerouslySetInnerHTML={{ __html: bodyHtml }}
          />
        ) : null}
        {layout.showHigher &&
        higherHtml &&
        (appearance.overflow === "truncate" || part === parts) ? (
          <div className="spell-higher">
            <p className="spell-higher-label">{t("higherLevels")}</p>
            <div dangerouslySetInnerHTML={{ __html: higherHtml }} />
          </div>
        ) : null}
      </div>
      <footer
        className={
          appearance.cardFace === "scroll"
            ? "spell-card-footer spell-card-footer-scroll"
            : "spell-card-footer"
        }
      >
        <div className="spell-card-footer-line">
          <span>{layout.showClasses ? spell.classes.join(", ") : ""}</span>
          <span>{layout.footerText || (layout.showSource ? spell.source : "")}</span>
        </div>
        {appearance.cardFace === "scroll" ? (
          <ScrollPrices level={spell.level} mode={appearance.scrollPrice} />
        ) : null}
      </footer>
    </article>
  );
}
