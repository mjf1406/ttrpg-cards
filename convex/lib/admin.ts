import { ConvexError, v } from "convex/values";

import { api } from "../_generated/api.js";
import type { Id } from "../_generated/dataModel.js";
import {
  internalMutation,
  type ActionCtx,
  type MutationCtx,
  type QueryCtx,
} from "../_generated/server.js";
import { requireAuthUserId } from "./auth.js";

/**
 * Require the signed-in user to be an app admin (Query / Mutation context).
 */
export async function requireAppAdmin(ctx: QueryCtx | MutationCtx): Promise<Id<"users">> {
  const userId = await requireAuthUserId(ctx);
  const user = await ctx.db.get("users", userId);
  if (!user?.isAppAdmin) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Admin access required",
    });
  }
  return userId;
}

/**
 * Require the signed-in user to be an app admin (Action context).
 */
export async function requireAdmin(ctx: ActionCtx): Promise<{ userId: string; email: string }> {
  const user = await ctx.runQuery(api.users.currentUser, {});
  if (!user?.email) {
    throw new ConvexError({
      code: "UNAUTHENTICATED",
      message: "Not authenticated",
    });
  }
  if (!user.isAppAdmin) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Admin access required",
    });
  }
  return { userId: user._id, email: user.email };
}

/**
 * One-time seeder: mark a user as an app admin.
 * PowerShell: `bunx convex run lib/admin:grantAppAdmin '{\"userId\":\"...\"}'`
 * bash/zsh: `bunx convex run lib/admin:grantAppAdmin '{"userId":"..."}'`
 */
export const grantAppAdmin = internalMutation({
  args: {
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get("users", args.userId as Id<"users">);
    if (!user) {
      throw new ConvexError({
        code: "NOT_FOUND",
        message: "User not found",
      });
    }
    await ctx.db.patch("users", args.userId, { isAppAdmin: true });
    return null;
  },
});
