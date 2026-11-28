import { DAY, HOUR, MINUTE, RateLimiter, WEEK } from "@convex-dev/rate-limiter";

import { components } from "../_generated/api.js";

const rateLimits = {
  accountDelete: { kind: "token bucket" as const, rate: 5, period: HOUR, capacity: 1 },
  signOutOtherSessions: { kind: "token bucket" as const, rate: 10, period: HOUR, capacity: 3 },
  adminResetPassword: { kind: "token bucket" as const, rate: 20, period: HOUR, capacity: 5 },
  fileUploadUrl: { kind: "token bucket" as const, rate: 30, period: HOUR, capacity: 10 },
  fileUploadUrlGlobal: { kind: "token bucket" as const, rate: 120, period: MINUTE, capacity: 40 },
  fileWatchPending: { kind: "token bucket" as const, rate: 30, period: HOUR, capacity: 10 },
  fileFinalize: { kind: "token bucket" as const, rate: 30, period: HOUR, capacity: 10 },
  fileFinalizeGlobal: { kind: "token bucket" as const, rate: 120, period: MINUTE, capacity: 40 },
  /** Per-user bound for hard reloads; client caches blobs forever under fileId. */
  fileGetBytes: { kind: "token bucket" as const, rate: 200, period: HOUR, capacity: 60 },
  fileGetBytesGlobal: { kind: "token bucket" as const, rate: 600, period: MINUTE, capacity: 120 },
  fileDelete: { kind: "token bucket" as const, rate: 60, period: HOUR, capacity: 20 },
  fileRename: { kind: "token bucket" as const, rate: 60, period: HOUR, capacity: 20 },
  updateLanguage: { kind: "token bucket" as const, rate: 30, period: HOUR, capacity: 10 },
  updateDisplayName: { kind: "token bucket" as const, rate: 30, period: HOUR, capacity: 10 },
  updateAvatar: { kind: "token bucket" as const, rate: 20, period: HOUR, capacity: 5 },
  clearAvatar: { kind: "token bucket" as const, rate: 20, period: HOUR, capacity: 5 },
  billingCheckout: { kind: "token bucket" as const, rate: 10, period: HOUR, capacity: 3 },
  billingCheckoutGlobal: { kind: "token bucket" as const, rate: 60, period: MINUTE, capacity: 20 },
  billingPortal: { kind: "token bucket" as const, rate: 20, period: HOUR, capacity: 5 },
  billingPortalGlobal: { kind: "token bucket" as const, rate: 60, period: MINUTE, capacity: 20 },
  billingChange: { kind: "token bucket" as const, rate: 10, period: HOUR, capacity: 3 },
  billingChangeGlobal: { kind: "token bucket" as const, rate: 60, period: MINUTE, capacity: 20 },
  billingCancel: { kind: "token bucket" as const, rate: 10, period: HOUR, capacity: 3 },
  billingCancelGlobal: { kind: "token bucket" as const, rate: 60, period: MINUTE, capacity: 20 },
  billingOrders: { kind: "token bucket" as const, rate: 60, period: HOUR, capacity: 20 },
  billingOrdersGlobal: { kind: "token bucket" as const, rate: 120, period: MINUTE, capacity: 40 },
  /** Anonymous Free-card download click tracking (prod only). */
  usageTrackDownload: { kind: "token bucket" as const, rate: 10, period: HOUR, capacity: 5 },
  usageTrackDownloadGlobal: {
    kind: "token bucket" as const,
    rate: 120,
    period: MINUTE,
    capacity: 40,
  },
  usageTrackSelfHost: { kind: "token bucket" as const, rate: 5, period: HOUR, capacity: 3 },
  usageTrackSelfHostGlobal: {
    kind: "token bucket" as const,
    rate: 60,
    period: MINUTE,
    capacity: 20,
  },
  deckSave: { kind: "token bucket" as const, rate: 60, period: HOUR, capacity: 20 },
  deckDelete: { kind: "token bucket" as const, rate: 30, period: HOUR, capacity: 10 },
  customSpellSave: { kind: "token bucket" as const, rate: 60, period: HOUR, capacity: 20 },
  /** Cloud feedback form — per signed-in user. */
  feedbackSubmitDaily: { kind: "token bucket" as const, rate: 10, period: DAY, capacity: 10 },
  feedbackSubmitWeekly: { kind: "token bucket" as const, rate: 20, period: WEEK, capacity: 20 },
};

export const rateLimiter = new RateLimiter(components.rateLimiter, rateLimits);

export type RateLimitName = keyof typeof rateLimits;
