import { createFileRoute } from "@tanstack/react-router";

import { APP_CONFIG } from "@/config/app";
import { MonsterWorkshop } from "@/features/monsters/MonsterWorkshop";

export const Route = createFileRoute("/_public/monsters")({
  head: () => ({
    meta: [{ title: APP_CONFIG.name }],
  }),
  component: MonsterWorkshop,
});
