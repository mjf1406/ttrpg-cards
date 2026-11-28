import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_public/weapons")({
  beforeLoad: () => {
    throw redirect({ to: "/items", replace: true });
  },
});
