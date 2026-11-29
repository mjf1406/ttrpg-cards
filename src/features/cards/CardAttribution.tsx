import type { ReactNode } from "react";
import { Trans } from "react-i18next";

import { cn } from "@/lib/utils";

/** D&D Beyond Systems Reference Document. */
export const SRD_DOCUMENT_URL = "https://www.dndbeyond.com/srd";

/** Creative Commons Attribution 4.0. */
export const CC_BY_4_URL = "https://creativecommons.org/licenses/by/4.0/";

/** 2024 basic rules, magic item values by rarity. */
export const RAW_PRICE_URL =
  "https://www.dndbeyond.com/sources/dnd/br-2024/magic-items#MagicItemValuesbyRarity";

/** Homebrew item price adjustments. */
export const HOMEBREW_PRICE_URL =
  "https://mikitz.github.io/homebrew-rules/?page=items#Item%20Price%20Adjustments";

/** Homebrew crafting rate: gold per day. */
export const HOMEBREW_GOLD_PER_DAY_URL =
  "https://mikitz.github.io/homebrew-rules/?page=crafting#Crafting";

/** Xanathar's scribe cost and time for a spell scroll. */
export const SCRIBE_SCROLL_URL =
  "https://roll20.net/compendium/dnd5e/Rules:Scribing%20Spell%20Scrolls";

/** 2024 rule: a spell scroll's value is twice its scribe cost. */
export const SCROLL_VALUE_URL =
  "https://www.dndbeyond.com/sources/dnd/br-2024/equipment#ScribingSpellScrolls";

function LicenseLink({
  href,
  children,
  className,
}: {
  href: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("underline underline-offset-2 hover:text-foreground", className)}
    >
      {children}
    </a>
  );
}

export function CardAttribution({
  className,
  showPriceSources = false,
  showScrollSources = false,
}: {
  className?: string;
  showPriceSources?: boolean;
  showScrollSources?: boolean;
}) {
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      <Trans
        ns="cards"
        i18nKey="attribution"
        components={{
          srd: <LicenseLink href={SRD_DOCUMENT_URL} />,
          cc: <LicenseLink href={CC_BY_4_URL} />,
        }}
      />
      {showPriceSources ? (
        <>
          {" "}
          <Trans
            ns="weapons"
            i18nKey="priceSources"
            components={{
              raw: <LicenseLink href={RAW_PRICE_URL} />,
              homebrew: <LicenseLink href={HOMEBREW_PRICE_URL} />,
            }}
          />
        </>
      ) : null}
      {showScrollSources ? (
        <>
          {" "}
          <Trans
            ns="spells"
            i18nKey="scrollSources"
            components={{
              scribe: <LicenseLink href={SCRIBE_SCROLL_URL} />,
              value: <LicenseLink href={SCROLL_VALUE_URL} />,
              prices: <LicenseLink href={HOMEBREW_PRICE_URL} />,
              gold: <LicenseLink href={HOMEBREW_GOLD_PER_DAY_URL} />,
            }}
          />
        </>
      ) : null}
    </p>
  );
}
