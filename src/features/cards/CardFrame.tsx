import type { CSSProperties, ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { CardBackOrnament } from "@/features/cards/CardBackOrnament";
import {
  CARD_FONT_STACK,
  CARD_SIZES,
  metricsFor,
  type CardBackSettings,
  type CardFontId,
  type CardSizeId,
  type FontMetrics,
  type FontSizeId,
  type OverflowMode,
  type SizeOverrides,
} from "@/lib/cards/appearance";
import { fillChrome, inkForColor } from "@/lib/cards/contrast";
import {
  cardLookClass,
  customLookVars,
  type CardLookId,
  type ColorPlace,
  type CustomLook,
} from "@/lib/cards/looks";

import "./cards.css";

type CardMark = { label: string; title: string; className?: string };

type AccentPair = { light: string; dark: string };

type FrameAppearance = {
  size: CardSizeId;
  font: CardFontId;
  fontSize: FontSizeId;
  customType: FontMetrics;
  overflow: OverflowMode;
  layout: SizeOverrides;
  back: CardBackSettings;
  colorMode: string;
  look: CardLookId;
  customLook: CustomLook;
  colorPlace: ColorPlace;
};

export function CardFrame({
  appearance,
  accent,
  name,
  subtitle,
  badge,
  stats,
  bodyHtml,
  extraHtml,
  extraLabel,
  footerLeft,
  footerRight,
  backLines,
  part = 1,
  parts = 1,
  face = "front",
  showName = true,
  showSubtitle = true,
  showBadge = true,
  showStats = true,
  showBody = true,
  showExtra = true,
  headerRows = 2,
  marks,
  badgeTitle,
  accentPair,
}: {
  appearance: FrameAppearance;
  accent: string;
  name: string;
  subtitle?: string;
  badge?: ReactNode;
  stats?: Array<{ label: string; value: string }>;
  bodyHtml: string;
  extraHtml?: string;
  extraLabel?: string;
  footerLeft?: string;
  footerRight?: string;
  backLines?: string[];
  part?: number;
  parts?: number;
  face?: "front" | "back";
  showName?: boolean;
  showSubtitle?: boolean;
  showBadge?: boolean;
  showStats?: boolean;
  showBody?: boolean;
  showExtra?: boolean;
  headerRows?: 2 | 3;
  marks?: { top?: CardMark; bottom?: CardMark };
  badgeTitle?: string;
  accentPair?: AccentPair;
}) {
  const { t } = useTranslation("cards");
  const size = CARD_SIZES[appearance.size];
  const metrics = metricsFor(appearance);
  const ink = appearance.colorMode === "bw" ? "#111111" : "#ffffff";
  const lightChrome = accentPair ? fillChrome(accentPair.light) : null;
  const darkChrome = accentPair ? fillChrome(accentPair.dark) : null;
  const accentVars =
    accentPair && lightChrome && darkChrome
      ? {
          "--spell-accent-light": accentPair.light,
          "--spell-accent-dark": accentPair.dark,
          "--spell-ink-light": lightChrome.ink,
          "--spell-ink-dark": darkChrome.ink,
          "--mark-fill-light": lightChrome.markFill,
          "--mark-fill-dark": darkChrome.markFill,
          "--header-edge-light": lightChrome.edge,
          "--header-edge-dark": darkChrome.edge,
          "--card-border-light": lightChrome.border,
          "--card-border-dark": darkChrome.border,
          "--mark-ink-light": lightChrome.ink,
          "--mark-ink-dark": darkChrome.ink,
        }
      : {
          "--spell-accent": accent,
          "--spell-ink": ink,
          "--mark-ink": inkForColor(accent),
        };
  const themeClass = accentPair ? "has-theme-accent" : "";
  const lookClass = cardLookClass(appearance.look, appearance.colorPlace);
  const lookVars = appearance.look === "custom" ? customLookVars(appearance.customLook) : {};
  const style = {
    width: `${size.widthIn}in`,
    height: `${size.heightIn}in`,
    ...accentVars,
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
  } as unknown as CSSProperties;

  if (face === "back") {
    return (
      <article
        className={["spell-card", "spell-card-back", lookClass, themeClass]
          .filter(Boolean)
          .join(" ")}
        style={style}
      >
        <CardBackOrnament back={appearance.back} />
        {appearance.back.showName ? <h3 className="spell-back-name">{name}</h3> : null}
        {(backLines ?? []).map((line) => (
          <p key={line} className="spell-back-line">
            {line}
          </p>
        ))}
      </article>
    );
  }

  const hasPart = parts > 1;
  const hasMarks = Boolean(marks?.top || marks?.bottom);
  const cardClass = [
    "spell-card",
    lookClass,
    appearance.colorMode === "bw" ? "spell-card-bw" : "",
    themeClass,
  ]
    .filter(Boolean)
    .join(" ");
  const headerClass = [
    "spell-card-header",
    hasPart ? "has-part" : "",
    hasMarks ? "has-marks" : "",
    headerRows === 3 ? "rows-3" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const statRows = showStats && part === 1 ? (stats ?? []).filter((row) => row.value) : [];

  return (
    <article className={cardClass} style={style}>
      <header className={headerClass}>
        <div className="spell-card-title-row">
          {showName ? (
            <h3 className="spell-card-name">{name}</h3>
          ) : (
            <span className="spell-card-name" />
          )}
        </div>
        {headerRows === 3 || showSubtitle ? (
          <div className="spell-school-line">
            {showSubtitle && subtitle ? (
              <span className="spell-school-name">{subtitle}</span>
            ) : null}
          </div>
        ) : null}
        {hasPart ? (
          <span className="spell-part">
            {part}/{parts}
          </span>
        ) : null}
        {marks?.top ? (
          <span
            className={["spell-mark", "spell-mark-conc", marks.top.className]
              .filter(Boolean)
              .join(" ")}
            title={marks.top.title}
          >
            {marks.top.label}
          </span>
        ) : null}
        {marks?.bottom ? (
          <span className="spell-mark-ritual">
            <span className="spell-mark" title={marks.bottom.title}>
              {marks.bottom.label}
            </span>
          </span>
        ) : null}
        {showBadge && badge ? (
          <span
            className={[
              "spell-level",
              typeof badge === "string" && badge.length > 1 ? "spell-level-long" : "",
              typeof badge !== "string" ? "spell-level-icon" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            title={badgeTitle}
          >
            {badge}
          </span>
        ) : null}
      </header>
      <div className="spell-card-body">
        {part > 1 ? <p className="spell-continued">{t("continued")}</p> : null}
        {statRows.length > 0 ? (
          <dl className="spell-stats">
            {statRows.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {showBody ? (
          <div
            className={
              appearance.overflow === "truncate" ? "spell-copy spell-copy-clip" : "spell-copy"
            }
            dangerouslySetInnerHTML={{ __html: bodyHtml }}
          />
        ) : null}
        {showExtra && extraHtml ? (
          <div className="spell-higher">
            {extraLabel ? <p className="spell-higher-label">{extraLabel}</p> : null}
            <div dangerouslySetInnerHTML={{ __html: extraHtml }} />
          </div>
        ) : null}
      </div>
      <footer className="spell-card-footer">
        <span>{footerLeft ?? ""}</span>
        <span>{footerRight ?? ""}</span>
      </footer>
    </article>
  );
}
