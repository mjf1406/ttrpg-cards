import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import {
  CARD_FONT_STACK,
  CARD_SIZES,
  isClassName,
  isSchool,
  LEVEL_COLORS,
  metricsFor,
  ornamentGlyph,
  type CardAppearance,
} from "@/lib/spells/appearance";
import type { Spell } from "@/lib/spells/types";
import { levelLabel, schoolLabel } from "@/features/spells/spellLabels";

import "./cards.css";

type SpellCardProps = {
  spell: Spell;
  appearance: CardAppearance;
  bodyHtml: string;
  higherHtml: string;
  part?: number;
  parts?: number;
  face?: "front" | "back";
};

function accent(spell: Spell, appearance: CardAppearance): string {
  if (appearance.colorMode === "bw") return "#111111";
  if (appearance.colorMode === "greyscale") {
    const shade = 70 + spell.level * 16;
    return `rgb(${shade} ${shade} ${shade})`;
  }
  if (appearance.colorMode === "mono") return appearance.monoColor;
  if (appearance.colorMode === "level") return LEVEL_COLORS[spell.level] ?? LEVEL_COLORS[0];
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
  const style = {
    width: `${size.widthIn}in`,
    height: `${size.heightIn}in`,
    "--spell-accent": accent(spell, appearance),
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
    background: appearance.colorMode === "bw" && face === "front" ? "#ffffff" : undefined,
    color: appearance.colorMode === "bw" && face === "front" ? "#111111" : undefined,
  } as CSSProperties;

  if (face === "back") {
    const glyph = ornamentGlyph(appearance.back);
    return (
      <article className="spell-card spell-card-back" style={style}>
        {glyph ? <div className="spell-back-ornament">{glyph}</div> : null}
        {appearance.back.showName ? <h3 className="spell-back-name">{spell.name}</h3> : null}
        {appearance.back.showInfo ? (
          <p>
            {levelLabel(spell.level, t)} · {schoolLabel(spell.school, t)}
          </p>
        ) : null}
        {appearance.back.showClass && spell.classes.length > 0 ? (
          <p>{spell.classes.join(", ")}</p>
        ) : null}
      </article>
    );
  }

  const tags = [spell.concentration ? t("concShort") : "", spell.ritual ? t("ritual") : ""].filter(
    Boolean,
  );
  const schoolName = schoolLabel(spell.school, t);
  const schoolText = layout.showLevel ? schoolName : `${levelLabel(spell.level, t)} ${schoolName}`;

  return (
    <article className="spell-card" style={style}>
      <header className="spell-card-header">
        <div className="spell-card-title-row">
          {layout.showName ? (
            <h3 className="spell-card-name">{spell.name}</h3>
          ) : (
            <span className="spell-card-name" />
          )}
          <span className="spell-level-group">
            {layout.showLevel ? <span className="spell-level">{spell.level}</span> : null}
            {parts > 1 ? (
              <span className="spell-part">
                {part}/{parts}
              </span>
            ) : null}
          </span>
        </div>
        {layout.showSchool || tags.length > 0 ? (
          <div className="spell-school-line">
            {layout.showSchool ? (
              <span className="spell-school-name">
                {schoolText}
                {layout.tagPosition === "inline" ? ` · ${tags.join(" · ")}` : ""}
              </span>
            ) : (
              <span />
            )}
            {layout.tagPosition === "right"
              ? tags.map((tag) => (
                  <span key={tag} className="spell-tag">
                    {tag}
                  </span>
                ))
              : null}
          </div>
        ) : null}
        {layout.tagPosition === "own" && tags.length > 0 ? (
          <div className="flex gap-1">
            {tags.map((tag) => (
              <span key={tag} className="spell-tag">
                {tag}
              </span>
            ))}
          </div>
        ) : null}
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
            className={appearance.overflow === "truncate" ? "spell-copy truncate" : "spell-copy"}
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
      <footer className="spell-card-footer">
        <span>{layout.showClasses ? spell.classes.join(", ") : ""}</span>
        <span>{layout.footerText || (layout.showSource ? spell.source : "")}</span>
      </footer>
    </article>
  );
}
