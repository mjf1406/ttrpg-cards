import type { Id } from "../_generated/dataModel.js";
import type { MutationCtx } from "../_generated/server.js";

/**
 * If `fileId` is the user's profile avatar, clear `avatarFileId` / `image`.
 */
export async function clearAvatarIfReferencesFile(
  ctx: MutationCtx,
  fileId: Id<"files">,
  userId: Id<"users">,
): Promise<void> {
  const user = await ctx.db.get("users", userId);
  if (!user || user.avatarFileId !== fileId) {
    return;
  }
  await ctx.db.patch("users", userId, {
    avatarFileId: undefined,
    image: undefined,
  });
}
