import type { ReactNode } from "react";

/** Authenticated shell. Account saves are gated at the mutation, not here. */
export function BillingGate({ children }: { children: ReactNode }) {
  return children;
}
