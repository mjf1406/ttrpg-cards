import { ConvexError, v } from "convex/values";

import { entitledMutation, entitledQuery } from "./lib/customFunctions.js";
import { rateLimiter } from "./lib/rateLimiter.js";

const deckKind = v.union(
  v.literal("spell"),
  v.literal("weapon"),
  v.literal("classFeature"),
  v.literal("classOption"),
  v.literal("monster"),
  v.literal("feat"),
);

const deckSummaryValidator = v.object({
  _id: v.id("decks"),
  name: v.string(),
  kind: deckKind,
  cardCount: v.number(),
  updatedAt: v.number(),
});

const deckValidator = v.object({
  _id: v.id("decks"),
  name: v.string(),
  kind: deckKind,
  spellKeys: v.array(v.string()),
  customs: v.array(v.any()),
  appearanceJson: v.string(),
  updatedAt: v.number(),
});

const MAX_NAME = 80;
const MAX_SPELLS = 400;

function cleanName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new ConvexError({ code: "INVALID_ARGUMENT", message: "Name the deck before saving." });
  }
  return trimmed.slice(0, MAX_NAME);
}

export const list = entitledQuery({
  args: {},
  returns: v.array(deckSummaryValidator),
  handler: async (ctx) => {
    const decks = await ctx.db
      .query("decks")
      .withIndex("by_user", (q) => q.eq("userId", ctx.userId))
      .take(100);
    return decks
      .map((deck) => ({
        _id: deck._id,
        name: deck.name,
        kind: deck.kind,
        cardCount: deck.spellKeys.length,
        updatedAt: deck.updatedAt,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

export const get = entitledQuery({
  args: { deckId: v.id("decks") },
  returns: v.union(deckValidator, v.null()),
  handler: async (ctx, args) => {
    const deck = await ctx.db.get("decks", args.deckId);
    if (!deck || deck.userId !== ctx.userId) return null;
    return {
      _id: deck._id,
      name: deck.name,
      kind: deck.kind,
      spellKeys: deck.spellKeys,
      customs: deck.customs,
      appearanceJson: deck.appearanceJson,
      updatedAt: deck.updatedAt,
    };
  },
});

export const save = entitledMutation({
  args: {
    deckId: v.optional(v.id("decks")),
    name: v.string(),
    kind: deckKind,
    spellKeys: v.array(v.string()),
    customs: v.array(v.any()),
    appearanceJson: v.string(),
  },
  returns: v.id("decks"),
  handler: async (ctx, args) => {
    await rateLimiter.limit(ctx, "deckSave", { key: ctx.userId, throws: true });
    const name = cleanName(args.name);
    if (args.spellKeys.length > MAX_SPELLS) {
      throw new ConvexError({
        code: "INVALID_ARGUMENT",
        message: "This deck has too many cards to save.",
      });
    }
    const updatedAt = Date.now();
    if (args.deckId) {
      const existing = await ctx.db.get("decks", args.deckId);
      if (!existing || existing.userId !== ctx.userId) {
        throw new ConvexError({ code: "NOT_FOUND", message: "That saved deck was not found." });
      }
      await ctx.db.patch("decks", args.deckId, {
        name,
        kind: args.kind,
        spellKeys: args.spellKeys,
        customs: args.customs,
        appearanceJson: args.appearanceJson,
        updatedAt,
      });
      return args.deckId;
    }
    return await ctx.db.insert("decks", {
      userId: ctx.userId,
      kind: args.kind,
      name,
      spellKeys: args.spellKeys,
      customs: args.customs,
      appearanceJson: args.appearanceJson,
      updatedAt,
    });
  },
});

export const rename = entitledMutation({
  args: { deckId: v.id("decks"), name: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await rateLimiter.limit(ctx, "deckSave", { key: ctx.userId, throws: true });
    const existing = await ctx.db.get("decks", args.deckId);
    if (!existing || existing.userId !== ctx.userId) {
      throw new ConvexError({ code: "NOT_FOUND", message: "That saved deck was not found." });
    }
    await ctx.db.patch("decks", args.deckId, { name: cleanName(args.name), updatedAt: Date.now() });
    return null;
  },
});

export const remove = entitledMutation({
  args: { deckId: v.id("decks") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await rateLimiter.limit(ctx, "deckDelete", { key: ctx.userId, throws: true });
    const existing = await ctx.db.get("decks", args.deckId);
    if (!existing || existing.userId !== ctx.userId) {
      throw new ConvexError({ code: "NOT_FOUND", message: "That saved deck was not found." });
    }
    await ctx.db.delete("decks", args.deckId);
    return null;
  },
});
