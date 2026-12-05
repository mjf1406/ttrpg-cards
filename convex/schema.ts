import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { languageValidator } from "./lib/languages.js";
import { v } from "convex/values";

const schema = defineSchema({
  ...authTables,
  /**
   * Extends Convex Auth `users` with an optional self-host/Electron avatar
   * file. Display URLs are resolved at query time from this id (see
   * `resolveUserImageUrl`); OAuth provider URLs remain in `image`.
   */
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    /** Personal `files` row used as the profile photo (self-host / Electron). */
    avatarFileId: v.optional(v.id("files")),
    /** Cloud feedback admin, Polar sync, and the first self-host account. */
    isAppAdmin: v.optional(v.boolean()),
  })
    .index("email", ["email"])
    .index("phone", ["phone"]),
  userSettings: defineTable({
    userId: v.id("users"),
    language: languageValidator,
  }).index("by_userId", ["userId"]),
  /**
   * Ownership registry for Convex storage blobs.
   * Only finalized uploads (validated MIME/size) get a row.
   * Personal files: avatars and feedback images.
   */
  files: defineTable({
    storageId: v.id("_storage"),
    userId: v.id("users"),
    name: v.string(),
    contentType: v.string(),
    size: v.number(),
    preset: v.string(),
    createdAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_storageId", ["storageId"]),
  /**
   * Saved card decks. `kind` selects the builder.
   * `spellKeys` stores card keys for every kind so older decks still load.
   * Appearance is JSON so layout options can grow without a migration for every knob.
   */
  decks: defineTable({
    userId: v.id("users"),
    kind: v.union(
      v.literal("spell"),
      v.literal("weapon"),
      v.literal("classFeature"),
      v.literal("classOption"),
      v.literal("monster"),
      v.literal("feat"),
    ),
    name: v.string(),
    spellKeys: v.array(v.string()),
    /** Custom cards this deck needs, so another device can print them. */
    customs: v.array(v.any()),
    appearanceJson: v.string(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),
  customSpells: defineTable({
    userId: v.id("users"),
    spellKey: v.string(),
    spell: v.any(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_key", ["userId", "spellKey"]),
  /**
   * Anonymous Free-card CTA clicks (cloud prod only). No user/IP fields.
   * Aggregated via @convex-dev/aggregate for range counts.
   */
  anonymousUsageEvents: defineTable({
    kind: v.union(v.literal("desktop_download"), v.literal("self_host_click")),
    os: v.optional(v.union(v.literal("windows"), v.literal("mac"), v.literal("ubuntu"))),
  }),
  /**
   * Daily GitHub Traffic clone counts (CI-adjusted). Synced by cron.
   */
  githubCloneDays: defineTable({
    dayKey: v.string(),
    dayStartMs: v.number(),
    rawCount: v.number(),
    ciSubtracted: v.number(),
    count: v.number(),
    uniques: v.number(),
    syncedAt: v.number(),
  }).index("by_dayKey", ["dayKey"]),
  /**
   * Cloud product feedback (message-in-a-bottle). Not used on self-host / Electron.
   */
  feedback: defineTable({
    userId: v.id("users"),
    type: v.union(v.literal("bug"), v.literal("feature"), v.literal("concern"), v.literal("other")),
    title: v.string(),
    body: v.string(),
    stepsToReproduce: v.optional(v.string()),
    expected: v.optional(v.string()),
    actual: v.optional(v.string()),
    severity: v.optional(v.union(v.literal("low"), v.literal("medium"), v.literal("high"))),
    useCase: v.optional(v.string()),
    proposedSolution: v.optional(v.string()),
    importance: v.optional(
      v.union(v.literal("nice"), v.literal("important"), v.literal("critical")),
    ),
    impact: v.optional(v.string()),
    wantReply: v.boolean(),
    attachmentFileIds: v.array(v.id("files")),
    createdAt: v.number(),
    archivedAt: v.optional(v.number()),
    /** Demo / seed rows — deletable via clearDemo. */
    isSeed: v.optional(v.boolean()),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_userId", ["userId"])
    .index("by_isSeed", ["isSeed"]),
});

export default schema;
