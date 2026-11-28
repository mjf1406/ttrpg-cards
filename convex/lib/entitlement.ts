import { ConvexError } from "convex/values";

import type { Id } from "../_generated/dataModel.js";
import type { MutationCtx, QueryCtx } from "../_generated/server.js";
import { polar } from "../polar.js";
import { isSelfHosted } from "./selfHosted.js";

/**
 * Throws unless the user has an active Polar subscription.
 * Polar's own `trialing` status does not count. There is no app-managed trial.
 * Self-hosted Docker and Electron installs always pass (Polar is disabled).
 */
export async function assertEntitled(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">,
): Promise<void> {
  if (isSelfHosted()) {
    return;
  }

  const subscription = await polar.getCurrentSubscription(ctx, { userId });
  if (subscription?.status === "active") {
    return;
  }

  throw new ConvexError({
    code: "SUBSCRIPTION_REQUIRED",
    message: "A paid plan is required to save to your account.",
  });
}

/** @deprecated Prefer `assertEntitled` — kept as an alias during migration. */
export const requireEntitlement = assertEntitled;
