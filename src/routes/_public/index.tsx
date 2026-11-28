import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { APP_CONFIG } from "@/config/app";
import { SpellWorkshop } from "@/features/spells/SpellWorkshop";

const workshopSearchSchema = z.object({
  s: z.string().optional(),
  size: z.string().optional(),
  font: z.string().optional(),
  face: z.string().optional(),
  color: z.string().optional(),
  long: z.string().optional(),
  backs: z.string().optional(),
});

export const Route = createFileRoute("/_public/")({
  validateSearch: workshopSearchSchema,
  head: () => ({
    meta: [{ title: APP_CONFIG.name }],
  }),
  component: WorkshopRoute,
});

function WorkshopRoute() {
  const search = Route.useSearch();
  return <SpellWorkshop search={search} />;
}
