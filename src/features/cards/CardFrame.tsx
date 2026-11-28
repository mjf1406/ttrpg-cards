import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import {
  CARD_FONT_STACK,
  CARD_SIZES,
  metricsFor,
  ornamentGlyph,
  type CardBackSettings,
  type CardFontId,
  type CardSizeId,
  type FontSizeId,
  type OverflowMode,
  type SizeOverrides,
} from "@/lib/cards/appearance";

import "./cards.css";

type FrameAppearance = {
  size: CardSizeId;
  font: CardFontId;
  fontSize: FontSizeId;
  overflow: OverflowMode;
  layout: SizeOverrides;
  back: CardBackSettings;
  colorMode: string;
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
}: {
  appearance: FrameAppearance;
  accent: string;
  name: string;
  subtitle?: string;
  badge?: string;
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
}) {
  const { t } = useTranslation("cards");
  const size = CARD_SIZES[appearance.size];
  const metrics = metricsFor(appearance);
  const ink = appearance.colorMode === "bw" ? "#111111" : "#ffffff";
  const style = {
    width: `${size.widthIn}in`,
    height: `${size.heightIn}in`,
    "--spell-accent": accent,
    "--spell-ink": ink,
    "--spell-name": `${metrics.namePt}pt`,
    "--spell-school": `${metrics.schoolPt}pt`,
    "--spell-stats": `${metrics.statsPt}pt`,
    "--spell-body": `${metrics.bodyPt}pt`,
    "--spell-higher": `${metrics.higherPt}pt`,
    "--spell-footer": `${metrics.footerPt}pt`,
    "--spell-line": String(metrics.lineHeight),
    "--spell-ornament": `${appearance.back.ornamentSize}pt`,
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
    const glyph = ornamentGlyph(appearance.back);
    return (
      <article className="spell-card spell-card-back" style={style}>
        {glyph ? <div className="spell-back-ornament">{glyph}</div> : null}
        {appearance.back.showName ? <h3 className="spell-back-name">{name}</h3> : null}
        {(backLines ?? []).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </article>
    );
  }

  const hasPart = parts > 1;
  const cardClass = appearance.colorMode === "bw" ? "spell-card spell-card-bw" : "spell-card";
  const headerClass = ["spell-card-header", hasPart ? "has-part" : ""].filter(Boolean).join(" ");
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
        <div className="spell-school-line">
          {showSubtitle && subtitle ? <span className="spell-school-name">{subtitle}</span> : null}
        </div>
        {hasPart ? (
          <span className="spell-part">
            {part}/{parts}
          </span>
        ) : null}
        {showBadge && badge ? <span className="spell-level">{badge}</span> : null}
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
