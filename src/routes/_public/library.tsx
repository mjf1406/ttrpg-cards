import { createFileRoute } from "@tanstack/react-router";

import { APP_CONFIG } from "@/config/app";
import { LibraryPage } from "@/features/spells/LibraryPage";

export const Route = createFileRoute("/_public/library")({
  head: () => ({
    meta: [{ title: `My library · ${APP_CONFIG.name}` }],
  }),
  component: LibraryPage,
});
