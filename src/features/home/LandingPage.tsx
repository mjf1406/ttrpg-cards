import type { CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import {
  GemIcon,
  ScrollTextIcon,
  SkullIcon,
  SparklesIcon,
  SwordsIcon,
  WandSparklesIcon,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import "@/features/cards/cards.css";

const CARD_STYLE = {
  width: "clamp(1.02in, 22vw, 1.72in)",
  height: "auto",
  aspectRatio: "63 / 88",
  "--spell-ink": "#ffffff",
  "--spell-name": "8pt",
  "--spell-school": "6.5pt",
  "--spell-body": "7pt",
  "--spell-footer": "6pt",
  "--spell-line": "1.25",
} as CSSProperties;

type SampleCardProps = {
  accent: string;
  name: string;
  meta: string;
  mark: string;
  body: string;
  footer: string;
};

function SampleCard({ accent, name, meta, mark, body, footer }: SampleCardProps) {
  const style = { ...CARD_STYLE, "--spell-accent": accent } as CSSProperties;

  return (
    <article className="spell-card shadow-xl" style={style}>
      <header className="spell-card-header">
        <div className="spell-card-title-row">
          <p className="spell-card-name">{name}</p>
        </div>
        <div className="spell-school-line">
          <span className="spell-school-name">{meta}</span>
        </div>
        <span className="spell-level">{mark}</span>
      </header>
      <div className="spell-card-body">
        <p className="m-0">{body}</p>
      </div>
      <footer className="spell-card-footer">
        <span>{footer}</span>
      </footer>
    </article>
  );
}

function DeckLink({
  to,
  title,
  body,
  accent,
  icon: Icon,
}: {
  to: "/spells" | "/items" | "/class-features" | "/class-options" | "/monsters" | "/feats";
  title: string;
  body: string;
  accent: string;
  icon: LucideIcon;
}) {
  return (
    <Link
      to={to}
      className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-5 outline-none transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="h-1.5 w-10 rounded-full" style={{ background: accent }} />
      <span className="flex items-center gap-2 font-heading text-lg font-semibold">
        <Icon aria-hidden className="size-4" />
        {title}
      </span>
      <span className="text-sm text-muted-foreground">{body}</span>
    </Link>
  );
}

const fanLinkClass =
  "rounded-lg outline-none transition-transform hover:z-20 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export function LandingPage() {
  const { t } = useTranslation("landing");

  const steps = [
    { title: t("stepBrowse"), body: t("stepBrowseBody") },
    { title: t("stepStyle"), body: t("stepStyleBody") },
    { title: t("stepPrint"), body: t("stepPrintBody") },
  ];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-10 sm:px-6 sm:py-14">
      <section className="relative overflow-hidden rounded-3xl border border-border bg-muted/40 px-5 py-10 sm:px-10 sm:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 size-64 rounded-full bg-[radial-gradient(circle,rgba(196,71,50,0.22),transparent_68%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 left-10 size-64 rounded-full bg-[radial-gradient(circle,rgba(61,108,181,0.18),transparent_70%)]"
        />
        <div className="relative grid items-center gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 max-w-xl flex-col gap-5">
            <p className="font-heading text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              {t("kicker")}
            </p>
            <h1 className="font-heading text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              {t("title")}
            </h1>
            <p className="text-base text-muted-foreground">{t("lead")}</p>
            <div>
              <Button
                size="lg"
                className="h-10 px-4 text-sm"
                nativeButton={false}
                render={<Link to="/spells" />}
              >
                {t("openSpells")}
              </Button>
            </div>
          </div>
          <div className="mx-auto min-w-0">
            <div className="flex items-end justify-center">
              <Link
                to="/class-features"
                className={cn(fanLinkClass, "relative origin-bottom -rotate-8")}
              >
                <SampleCard
                  accent="#8f3d2c"
                  name={t("sampleRage")}
                  meta={t("sampleRageMeta")}
                  mark={t("sampleRageMark")}
                  body={t("sampleRageBody")}
                  footer={t("sampleRageFooter")}
                />
              </Link>
              <Link to="/spells" className={cn(fanLinkClass, "relative z-10 -mx-5 origin-bottom")}>
                <SampleCard
                  accent="#c44732"
                  name={t("sampleFireball")}
                  meta={t("sampleFireballMeta")}
                  mark={t("sampleFireballMark")}
                  body={t("sampleFireballBody")}
                  footer={t("sampleFireballFooter")}
                />
              </Link>
              <Link to="/items" className={cn(fanLinkClass, "relative origin-bottom rotate-8")}>
                <SampleCard
                  accent="#c4a035"
                  name={t("sampleFlame")}
                  meta={t("sampleFlameMeta")}
                  mark={t("sampleFlameMark")}
                  body={t("sampleFlameBody")}
                  footer={t("sampleFlameFooter")}
                />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="font-heading text-2xl font-semibold">{t("chooseDeck")}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <DeckLink
            to="/spells"
            title={t("spellsTitle")}
            body={t("spellsBody")}
            accent="#c44732"
            icon={SparklesIcon}
          />
          <DeckLink
            to="/items"
            title={t("weaponsTitle")}
            body={t("weaponsBody")}
            accent="#c4a035"
            icon={GemIcon}
          />
          <DeckLink
            to="/class-features"
            title={t("featuresTitle")}
            body={t("featuresBody")}
            accent="#3d6cb5"
            icon={ScrollTextIcon}
          />
          <DeckLink
            to="/class-options"
            title={t("optionsTitle")}
            body={t("optionsBody")}
            accent="#5b3d86"
            icon={WandSparklesIcon}
          />
          <DeckLink
            to="/monsters"
            title={t("monstersTitle")}
            body={t("monstersBody")}
            accent="#5b3d86"
            icon={SkullIcon}
          />
          <DeckLink
            to="/feats"
            title={t("featsTitle")}
            body={t("featsBody")}
            accent="#7a2e2e"
            icon={SwordsIcon}
          />
        </div>
      </section>

      <section>
        <ol className="grid gap-8 border-t border-border pt-8 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-2">
              <span className="font-heading text-sm font-semibold text-muted-foreground">
                0{index + 1}
              </span>
              <h2 className="font-heading text-xl font-semibold">{step.title}</h2>
              <p className="text-sm text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
