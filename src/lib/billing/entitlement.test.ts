import { describe, expect, test } from "vite-plus/test";

import { deriveEntitlement } from "@/lib/billing/entitlement";

describe("deriveEntitlement", () => {
  test("only an active subscription unlocks account saves", () => {
    expect(deriveEntitlement({ subscriptionStatus: "active" }).status).toBe("active");
    expect(deriveEntitlement({ subscriptionStatus: "trialing" }).status).toBe("none");
    expect(deriveEntitlement({ subscriptionStatus: null }).status).toBe("none");
    expect(deriveEntitlement({ subscriptionStatus: "canceled" }).status).toBe("none");
  });
});
