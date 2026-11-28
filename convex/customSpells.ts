import { ConvexError, v } from "convex/values";

import { entitledMutation, entitledQuery } from "./lib/customFunctions.js";
import { rateLimiter } from "./lib/rateLimiter.js";

const customSpellValidator = v.object({
  _id: v.id("customSpells"),
  spellKey: v.string(),
  spell: v.any(),
  updatedAt: v.number(),
});

export const list = entitledQuery({
  args: {},
  returns: v.array(customSpellValidator),
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("customSpells")
      .withIndex("by_user", (q) => q.eq("userId", ctx.userId))
      .take(200);
    return rows
      .map((row) => ({
        _id: row._id,
        spellKey: row.spellKey,
        spell: row.spell,
        updatedAt: row.updatedAt,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

export const save = entitledMutation({
  args: {
    spellKey: v.string(),
    spell: v.any(),
  },
  returns: v.id("customSpells"),
  handler: async (ctx, args) => {
    await rateLimiter.limit(ctx, "customSpellSave", { key: ctx.userId, throws: true });
    const spellKey = args.spellKey.trim();
    if (!spellKey) {
      throw new ConvexError({ code: "INVALID_ARGUMENT", message: "Spell name is required." });
    }
    const existing = await ctx.db
      .query("customSpells")
      .withIndex("by_user_key", (q) => q.eq("userId", ctx.userId).eq("spellKey", spellKey))
      .unique();
    const updatedAt = Date.now();
    if (existing) {
      await ctx.db.patch("customSpells", existing._id, { spell: args.spell, updatedAt });
      return existing._id;
    }
    return await ctx.db.insert("customSpells", {
      userId: ctx.userId,
      spellKey,
      spell: args.spell,
      updatedAt,
    });
  },
});

export const remove = entitledMutation({
  args: { spellKey: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await rateLimiter.limit(ctx, "customSpellSave", { key: ctx.userId, throws: true });
    const existing = await ctx.db
      .query("customSpells")
      .withIndex("by_user_key", (q) => q.eq("userId", ctx.userId).eq("spellKey", args.spellKey))
      .unique();
    if (!existing) return null;
    await ctx.db.delete("customSpells", existing._id);
    return null;
  },
});
