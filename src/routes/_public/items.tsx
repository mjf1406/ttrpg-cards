import { createFileRoute } from "@tanstack/react-router";

import { APP_CONFIG } from "@/config/app";
import { WeaponWorkshop } from "@/features/weapons/WeaponWorkshop";

export const Route = createFileRoute("/_public/items")({
  head: () => ({
    meta: [{ title: APP_CONFIG.name }],
  }),
  component: WeaponWorkshop,
});
