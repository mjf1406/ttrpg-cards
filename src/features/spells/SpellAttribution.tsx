import type { ReactNode } from "react";
import { Trans } from "react-i18next";

import { cn } from "@/lib/utils";

/** SRD 5.1, the source of the bundled 2014 spell text. */
export const SRD_DOCUMENT_URL = "https://media.wizards.com/2016/downloads/DND/SRD-OGL_V5.1.pdf";

/** Creative Commons Attribution 4.0, the license named in the spell notice. */
export const CC_BY_4_URL = "https://creativecommons.org/licenses/by/4.0/";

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

export function SpellAttribution({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      <Trans
        ns="spells"
        i18nKey="attribution"
        components={{
          srd: <LicenseLink href={SRD_DOCUMENT_URL} />,
          cc: <LicenseLink href={CC_BY_4_URL} className="whitespace-nowrap" />,
        }}
      />
    </p>
  );
}
