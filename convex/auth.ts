import Google from "@auth/core/providers/google";
import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";

import { sanitizeAvatarUrl } from "./lib/avatarUrl.js";
import { isSelfHosted } from "./lib/selfHosted.js";

function passwordProfile(params: Record<string, unknown>) {
  const email = String(params.email ?? "").trim();
  const firstName = typeof params.firstName === "string" ? params.firstName.trim() : "";
  const lastName = typeof params.lastName === "string" ? params.lastName.trim() : "";
  const name = [firstName, lastName].filter(Boolean).join(" ");
  return {
    email,
    ...(name.length > 0 ? { name } : {}),
  };
}

const providers = [
  Password({ profile: passwordProfile }),
  ...(process.env.AUTH_GOOGLE_ID ? [Google] : []),
];

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers,
  callbacks: {
    afterUserCreatedOrUpdated: async (ctx, { userId, existingUserId }) => {
      const user = await ctx.db.get("users", userId);
      if (!user) {
        return;
      }
      // First registered account on a self-host / Electron instance becomes admin.
      let makeAdmin = false;
      if (isSelfHosted() && existingUserId === null) {
        const sample = await ctx.db.query("users").take(2);
        if (sample.length === 1) {
          makeAdmin = true;
        }
      }
      const safeImage = sanitizeAvatarUrl(user.image);
      // `patch` cannot unset optional fields; replace without a bad `image`.
      const {
        _id: _ignoredId,
        _creationTime: _ignoredCreation,
        image: _ignoredImage,
        ...rest
      } = user;
      const adminPatch = makeAdmin ? { isAppAdmin: true as const } : {};
      if (user.image === safeImage || (user.image === undefined && safeImage === null)) {
        if (makeAdmin) {
          await ctx.db.patch("users", userId, adminPatch);
        }
        return;
      }
      if (safeImage) {
        await ctx.db.replace("users", userId, { ...rest, image: safeImage, ...adminPatch });
      } else {
        await ctx.db.replace("users", userId, { ...rest, ...adminPatch });
      }
    },
  },
});
