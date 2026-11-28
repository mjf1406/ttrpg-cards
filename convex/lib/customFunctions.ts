import { customMutation, customQuery } from "convex-helpers/server/customFunctions";

import type { Id } from "../_generated/dataModel.js";
import type { MutationCtx, QueryCtx } from "../_generated/server.js";
import { mutation, query } from "../_generated/server.js";
import { requireAuthUserId } from "./auth.js";
import { assertEntitled } from "./entitlement.js";

/**
 * Mutation wrapper that requires authentication.
 * Soft-auth queries (empty/null when logged out) should keep using plain `query`.
 *
 * Note: wrappers are built from base `mutation`/`query` (not nested custom builders).
 * Nesting `customMutation(authedMutation, …)` loses CustomCtx typing in convex-helpers.
 */
export const authedMutation = customMutation(mutation, {
  args: {},
  input: async (ctx) => {
    const userId = await requireAuthUserId(ctx);
    return { ctx: { userId }, args: {} };
  },
});

/**
 * Mutation wrapper that requires authentication and a paid plan.
 * Self-host and Electron skip the plan check.
 */
export const entitledMutation = customMutation(mutation, {
  args: {},
  input: async (ctx) => {
    const userId = await requireAuthUserId(ctx);
    await assertEntitled(ctx, userId);
    return { ctx: { userId }, args: {} };
  },
});

/**
 * Query wrapper that requires authentication.
 *
 * This should be used for queries that should never run while logged out.
 * Client-side, use `useAuthedQuery` to avoid calling the query with "skip".
 */
export const authedQuery = customQuery(query, {
  args: {},
  input: async (ctx) => {
    const userId = await requireAuthUserId(ctx);
    return { ctx: { userId }, args: {} };
  },
});

/**
 * Query wrapper that requires authentication and a paid plan.
 * Self-host and Electron skip the plan check.
 */
export const entitledQuery = customQuery(query, {
  args: {},
  input: async (ctx) => {
    const userId = await requireAuthUserId(ctx);
    await assertEntitled(ctx, userId);
    return { ctx: { userId }, args: {} };
  },
});

export type AuthedCtx = (QueryCtx | MutationCtx) & { userId: Id<"users"> };
