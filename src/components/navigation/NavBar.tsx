import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useConvexAuth } from "@convex-dev/auth/react";
import { MenuIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isAccountSignInEnabled } from "@/lib/auth/accountSignIn";
import { getLanguageOption, isAppLanguage } from "@/lib/languages";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { ThemeToggle } from "../theme/theme-toggle";
import { FeedbackNavButton } from "@/components/navigation/FeedbackNavButton";
import { NavUser } from "@/components/navigation/NavUser";
import { Logo } from "@/components/brand/Logo";
import { ConnectionStatus } from "@/components/navigation/ConnectionStatus";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useIsAppAdmin } from "@/hooks/admin/useIsAppAdmin";
import { isSelfHosted } from "@/lib/selfHosted";

const BASE_NAV_LINKS = [
  { to: "/spells", labelKey: "navSpells" },
  { to: "/items", labelKey: "navWeapons" },
  { to: "/class-features", labelKey: "navClassFeatures" },
  { to: "/class-options", labelKey: "navClassOptions" },
  { to: "/monsters", labelKey: "navMonsters" },
  { to: "/feats", labelKey: "navFeats" },
  { to: "/library", labelKey: "library" },
  { to: "/account", labelKey: "account" },
  { to: "/billing", labelKey: "billing" },
  { to: "/settings", labelKey: "settings" },
] as const;

const ACCOUNT_NAV_PATHS = new Set<string>(["/account", "/billing", "/settings"]);

function placeLibraryAfterSpells<T extends { to: string }>(links: readonly T[]): T[] {
  const library = links.find((link) => link.to === "/library");
  if (!library) {
    return [...links];
  }

  const withoutLibrary = links.filter((link) => link.to !== "/library");
  const spellsIndex = withoutLibrary.findIndex((link) => link.to === "/spells");
  if (spellsIndex < 0) {
    return [...withoutLibrary, library];
  }

  return [
    ...withoutLibrary.slice(0, spellsIndex + 1),
    library,
    ...withoutLibrary.slice(spellsIndex + 1),
  ];
}

const desktopLinkClassName =
  "group relative inline-flex h-full items-center px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[status=active]:text-foreground data-[status=active]:after:absolute data-[status=active]:after:inset-x-2 data-[status=active]:after:-bottom-px data-[status=active]:after:h-0.5 data-[status=active]:after:bg-foreground data-[status=active]:after:content-['']";

const mobileLinkClassName =
  "group block w-full rounded-md border-l-2 border-transparent px-3 py-3 text-base font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[status=active]:border-foreground data-[status=active]:bg-muted data-[status=active]:text-foreground";

function NavLinkLabel({ label }: { label: string }) {
  return (
    <span className="inline-grid">
      <span className="col-start-1 row-start-1 group-data-[status=active]:font-semibold">
        {label}
      </span>
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 font-semibold">
        {label}
      </span>
    </span>
  );
}

const navLinkActiveOptions = { exact: true, includeSearch: false } as const;

export function Navbar() {
  const { t, i18n } = useTranslation("common");
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAdmin } = useIsAppAdmin();
  const { isAuthenticated } = useConvexAuth();
  const selfHosted = isSelfHosted();
  const showAdmin = selfHosted && isAdmin;
  const showAccountLinks = isAccountSignInEnabled() || isAuthenticated;
  const sortLocale = isAppLanguage(i18n.language)
    ? getLanguageOption(i18n.language).htmlLang
    : i18n.language;

  const navLinks = placeLibraryAfterSpells(
    [
      ...BASE_NAV_LINKS.filter((link) => showAccountLinks || !ACCOUNT_NAV_PATHS.has(link.to)),
      ...(showAdmin ? [{ to: "/admin" as const, labelKey: "admin" as const }] : []),
    ].sort((left, right) =>
      t(left.labelKey).localeCompare(t(right.labelKey), sortLocale, { sensitivity: "base" }),
    ),
  );

  return (
    <header className="no-print sticky top-0 z-40 border-b border-border bg-background pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link
          to="/"
          className="flex shrink-0 items-center outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Logo />
        </Link>
        <nav className="hidden h-full min-w-0 flex-1 items-stretch justify-center gap-1 md:flex">
          {navLinks.map(({ to, labelKey }) => (
            <Link
              key={to}
              to={to}
              className={desktopLinkClassName}
              activeOptions={navLinkActiveOptions}
            >
              <NavLinkLabel label={t(labelKey)} />
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" className="md:hidden" />}>
              <MenuIcon />
              <span className="sr-only">{t("openNavMenu")}</span>
            </SheetTrigger>
            <SheetContent side="right" className="w-3/4 sm:max-w-sm">
              <SheetHeader>
                <SheetTitle>{t("navMenu")}</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-1 flex-col gap-1 px-4">
                {navLinks.map(({ to, labelKey }) => (
                  <Link
                    key={to}
                    to={to}
                    className={mobileLinkClassName}
                    activeOptions={navLinkActiveOptions}
                    onClick={() => setMobileOpen(false)}
                  >
                    <NavLinkLabel label={t(labelKey)} />
                  </Link>
                ))}
              </nav>
              <SheetFooter className="border-t border-border">
                <div className="flex items-center gap-2">
                  <ThemeToggle />
                  <LanguageSwitcher />
                </div>
              </SheetFooter>
            </SheetContent>
          </Sheet>
          <FeedbackNavButton />
          <ConnectionStatus />
          <NavUser variant="avatar" />
          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
}
