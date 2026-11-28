import { SessionValidityGuard } from "@/components/auth/SessionValidityGuard";
import { AppUpdateReadyDialog } from "@/components/classroom/AppUpdateReadyDialog";
import PendingComponent from "@/components/loading/PendingComponent";
import { BillingGate } from "@/components/billing/BillingGate";
import { isAccountSignInEnabled } from "@/lib/auth/accountSignIn";
import { relativeLocationHref } from "@/lib/auth/relativeLocation";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: ({ context, location }) => {
    if (context.auth.isLoading) {
      return;
    }
    if (!context.auth.isAuthenticated) {
      if (!isAccountSignInEnabled()) {
        throw redirect({ to: "/" });
      }
      throw redirect({
        to: "/login",
        search: { redirect: relativeLocationHref(location) },
      });
    }
  },
  component: function AuthenticatedLayout() {
    const { auth } = Route.useRouteContext();

    if (!auth.isLoading && !auth.isAuthenticated) {
      return null;
    }

    if (auth.isLoading) {
      return <PendingComponent inset />;
    }

    return (
      <>
        <SessionValidityGuard />
        <BillingGate>
          <Outlet />
          <AppUpdateReadyDialog />
        </BillingGate>
      </>
    );
  },
});
