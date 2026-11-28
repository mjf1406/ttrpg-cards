import { ConvexError } from "convex/values";

import type { Doc, Id } from "../_generated/dataModel.js";
import type { MutationCtx, QueryCtx } from "../_generated/server.js";

/**
 * Load a file the caller owns. Uniform deny when missing or not owned.
 */
export async function requireFileOwner(
  ctx: Pick<QueryCtx | MutationCtx, "db">,
  fileId: Id<"files">,
  userId: Id<"users">,
): Promise<Doc<"files">> {
  const file = await ctx.db.get("files", fileId);
  if (!file || file.userId !== userId) {
    throw new ConvexError({
      code: "UPLOAD_FORBIDDEN",
      message: "File not found or access denied",
    });
  }
  return file;
}

/** Whether the caller may read file bytes. Only the owner may. */
export async function canAccessFile(
  _ctx: QueryCtx | MutationCtx,
  file: Doc<"files">,
  userId: Id<"users">,
): Promise<boolean> {
  return file.userId === userId;
}
