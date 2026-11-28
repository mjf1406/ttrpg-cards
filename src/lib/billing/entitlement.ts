export type EntitlementStatus = "active" | "none";

export type EntitlementInput = {
  subscriptionStatus: string | null;
};

export type DerivedEntitlement = {
  status: EntitlementStatus;
};

/**
 * A paid plan is an active Polar subscription. Polar's own trial does not count.
 * Self-host reports status "active" from the server.
 * Keep `Date.now()` out of Convex queries — this runs on the client.
 */
export function deriveEntitlement(input: EntitlementInput): DerivedEntitlement {
  if (input.subscriptionStatus === "active") {
    return { status: "active" };
  }
  return { status: "none" };
}
