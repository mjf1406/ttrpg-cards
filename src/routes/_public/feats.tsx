import { createFileRoute } from "@tanstack/react-router";

import { APP_CONFIG } from "@/config/app";
import { FeatWorkshop } from "@/features/feats/FeatWorkshop";

export const Route = createFileRoute("/_public/feats")({
  head: () => ({
    meta: [{ title: APP_CONFIG.name }],
  }),
  component: FeatWorkshop,
});
