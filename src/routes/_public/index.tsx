import { createFileRoute, redirect } from "@tanstack/react-router";

import { APP_CONFIG } from "@/config/app";
import { LandingPage } from "@/features/home/LandingPage";
import { hasWorkshopSearch, workshopSearchSchema } from "@/lib/spells/workshopSearch";

export const Route = createFileRoute("/_public/")({
  validateSearch: workshopSearchSchema,
  beforeLoad: ({ search }) => {
    if (hasWorkshopSearch(search)) {
      throw redirect({ to: "/spells", search, replace: true });
    }
  },
  head: () => ({
    meta: [{ title: APP_CONFIG.name }],
  }),
  component: LandingPage,
});
