import type { ReactNode, SVGProps } from "react";
import { useTranslation } from "react-i18next";

import { Logo } from "@/components/brand/Logo";
import { LanguageSelect } from "@/components/i18n/LanguageSelect";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { APP_CONFIG } from "@/config/app";
import { useAppLanguage } from "@/i18n/language-context";
import { cn } from "@/lib/utils";

/** Lucide no longer ships a GitHub mark; keep a simple brand SVG. */
function GithubIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.387.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.73.083-.73 1.205.085 1.84 1.237 1.84 1.237 1.07 1.834 2.807 1.304 3.492.997.108-.775.418-1.305.762-1.605-2.665-.305-5.467-1.334-5.467-5.93 0-1.31.468-2.38 1.236-3.22-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.29-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.91 1.235 3.22 0 4.61-2.807 5.624-5.48 5.92.43.37.823 1.102.823 2.222 0 1.606-.015 2.896-.015 3.286 0 .32.216.694.825.576C20.565 21.795 24 17.295 24 12 24 5.37 18.63 0 12 0z" />
    </svg>
  );
}

function FooterExternalLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Button
      variant="link"
      size="sm"
      className={cn("h-auto justify-start px-0 text-muted-foreground", className)}
      nativeButton={false}
      render={<a href={href} target="_blank" rel="noopener noreferrer" />}
    >
      {children}
    </Button>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <div className="flex flex-col items-start gap-2">{children}</div>
    </div>
  );
}

function FooterBrand() {
  const { t } = useTranslation("common");

  return (
    <div className="@container/footer-brand flex flex-col gap-4">
      <a
        href={APP_CONFIG.marketingUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="w-fit outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {/* Horizontal when the brand column is wide enough; stacked when narrow. */}
        <span className="hidden @[16rem]/footer-brand:block">
          <Logo />
        </span>
        <span className="@[16rem]/footer-brand:hidden">
          <Logo layout="stacked" />
        </span>
      </a>
      <p className="max-w-xs text-sm text-muted-foreground">{t("footerTagline")}</p>
      <Button
        variant="outline"
        size="icon"
        nativeButton={false}
        render={
          <a
            href={APP_CONFIG.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("github")}
          />
        }
      >
        <GithubIcon />
      </Button>
      <Separator />
      <div className="flex flex-col items-start gap-2">
        <FooterExternalLink href={APP_CONFIG.roadMap}>{t("roadmap")}</FooterExternalLink>
        <FooterExternalLink href={APP_CONFIG.changeLog}>{t("changelog")}</FooterExternalLink>
      </div>
    </div>
  );
}

function FooterLegal() {
  const { t } = useTranslation("common");

  return (
    <FooterColumn title={t("footerLegal")}>
      <FooterExternalLink href={APP_CONFIG.privacyUrl}>{t("privacyPolicy")}</FooterExternalLink>
      <FooterExternalLink href={APP_CONFIG.termsUrl}>{t("termsAndConditions")}</FooterExternalLink>
      <FooterExternalLink href={APP_CONFIG.cookieUrl}>{t("cookiePolicy")}</FooterExternalLink>
    </FooterColumn>
  );
}

function FooterMeta() {
  const { t } = useTranslation("common");
  const { language, setLanguage, isSaving } = useAppLanguage();
  const year = new Date().getFullYear();

  return (
    <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
      <p className="text-xs text-muted-foreground">{t("copyright", { year })}</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <LanguageSelect
          value={language}
          onValueChange={setLanguage}
          disabled={isSaving}
          triggerClassName="w-auto min-w-40"
        />
        <ThemeToggle />
      </div>
    </div>
  );
}

type AppFooterProps = {
  className?: string;
  /** `sidebar` is the compact footer pinned to the deck sidebar. */
  variant?: "page" | "sidebar";
};

function SidebarFooter({ className }: { className?: string }) {
  const { t } = useTranslation("common");
  const { language, setLanguage, isSaving } = useAppLanguage();
  const year = new Date().getFullYear();
  const links = [
    { href: APP_CONFIG.roadMap, label: t("roadmap") },
    { href: APP_CONFIG.privacyUrl, label: t("privacyPolicy") },
    { href: APP_CONFIG.changeLog, label: t("changelog") },
    { href: APP_CONFIG.termsUrl, label: t("termsAndConditions") },
    { href: APP_CONFIG.cookieUrl, label: t("cookiePolicy") },
  ];

  return (
    <footer className={cn("shrink-0 border-t bg-background px-3 py-2", className)}>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <a
            href={APP_CONFIG.marketingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-fit outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Logo />
          </a>
          <Button
            variant="outline"
            size="icon-sm"
            nativeButton={false}
            render={
              <a
                href={APP_CONFIG.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("github")}
              />
            }
          >
            <GithubIcon />
          </Button>
        </div>
        <p className="text-xs leading-snug text-muted-foreground">{t("footerTagline")}</p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
          {links.map((link) => (
            <FooterExternalLink key={link.href} href={link.href} className="text-xs">
              {link.label}
            </FooterExternalLink>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <p className="shrink-0 text-xs text-muted-foreground">{t("copyright", { year })}</p>
          <LanguageSelect
            value={language}
            onValueChange={setLanguage}
            disabled={isSaving}
            triggerClassName="h-7 min-w-0 flex-1 px-2"
          />
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}

export function AppFooter({ className, variant = "page" }: AppFooterProps) {
  if (variant === "sidebar") {
    return <SidebarFooter className={className} />;
  }

  return (
    <footer className={cn("mt-64 shrink-0 border-t bg-background", className)}>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-8">
        <div className="grid gap-8 sm:grid-cols-2">
          <FooterBrand />
          <FooterLegal />
        </div>
        <Separator />
        <FooterMeta />
      </div>
    </footer>
  );
}
