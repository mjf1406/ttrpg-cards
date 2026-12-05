import { Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";

import { AppFooter } from "@/components/navigation/AppFooter";
import { Navbar } from "@/components/navigation/NavBar";

export const Route = createFileRoute("/_public")({
  component: PublicLayout,
});

function PublicLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const onWorkshop =
    pathname === "/spells" ||
    pathname === "/items" ||
    pathname === "/weapons" ||
    pathname === "/class-features" ||
    pathname === "/class-options" ||
    pathname === "/monsters" ||
    pathname === "/feats";

  return (
    <div>
      <div
        className={
          onWorkshop
            ? "flex h-svh min-h-0 flex-col overflow-hidden print:h-auto print:overflow-visible"
            : "flex min-h-svh flex-col"
        }
      >
        <Navbar />
        <div className="flex min-h-0 flex-1 flex-col">
          <Outlet />
        </div>
      </div>
      {/* Cards page keeps this footer below the large breakpoint; the deck sidebar owns it there. */}
      <AppFooter className={onWorkshop ? "lg:hidden" : undefined} />
    </div>
  );
}
