import { createFileRoute } from "@tanstack/react-router";

import { APP_CONFIG } from "@/config/app";
import { ClassOptionWorkshop } from "@/features/classOptions/ClassOptionWorkshop";

export const Route = createFileRoute("/_public/class-options")({
  head: () => ({
    meta: [{ title: APP_CONFIG.name }],
  }),
  component: ClassOptionWorkshop,
});
