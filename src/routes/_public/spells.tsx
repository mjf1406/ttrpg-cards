import { createFileRoute } from "@tanstack/react-router";

import { APP_CONFIG } from "@/config/app";
import { SpellWorkshop } from "@/features/spells/SpellWorkshop";
import { workshopSearchSchema } from "@/lib/spells/workshopSearch";

export const Route = createFileRoute("/_public/spells")({
  validateSearch: workshopSearchSchema,
  head: () => ({
    meta: [{ title: `Spells · ${APP_CONFIG.name}` }],
  }),
  component: SpellsRoute,
});

function SpellsRoute() {
  const search = Route.useSearch();
  return <SpellWorkshop search={search} />;
}
