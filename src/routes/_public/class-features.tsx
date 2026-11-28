import { createFileRoute } from "@tanstack/react-router";

import { APP_CONFIG } from "@/config/app";
import { FeatureWorkshop } from "@/features/classFeatures/FeatureWorkshop";

export const Route = createFileRoute("/_public/class-features")({
  head: () => ({
    meta: [{ title: APP_CONFIG.name }],
  }),
  component: FeatureWorkshop,
});
