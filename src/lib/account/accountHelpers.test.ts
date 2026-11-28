import { describe, expect, test } from "vite-plus/test";

import { accountDeleteConfirmationPhrase, providerDisplayName } from "@/lib/account/accountHelpers";
import { deriveEntitlement } from "@/lib/billing/entitlement";
import { buildPlanSummary } from "@/lib/billing/planSummary";

describe("accountDeleteConfirmationPhrase", () => {
  test("uses email when present", () => {
    expect(accountDeleteConfirmationPhrase("  user@example.com ")).toBe("delete user@example.com");
  });

  test("falls back without email", () => {
    expect(accountDeleteConfirmationPhrase(null)).toBe("delete my account");
    expect(accountDeleteConfirmationPhrase(undefined)).toBe("delete my account");
    expect(accountDeleteConfirmationPhrase("   ")).toBe("delete my account");
  });
});

describe("providerDisplayName", () => {
  test("formats known and unknown providers", () => {
    expect(providerDisplayName("google")).toBe("Google");
    expect(providerDisplayName("password")).toBe("Password");
    expect(providerDisplayName("github")).toBe("Github");
  });
});

describe("buildPlanSummary", () => {
  const t = (key: string, options?: Record<string, unknown>) => {
    if (key === "summaryRenews") {
      return `${options?.plan} · renews ${options?.date}`;
    }
    if (key === "summaryCancels") {
      return `${options?.plan} · cancels ${options?.date}`;
    }
    const labels: Record<string, string> = {
      freeTitle: "Free",
      freeSaveLine: "Free — lists stay in this browser",
      proLabel: "Pro",
      monthlyTitle: "Monthly",
      yearlyTitle: "Yearly",
      dateUnknown: "—",
    };
    return labels[key] ?? key;
  };

  test("returns free when entitlement is missing", () => {
    expect(
      buildPlanSummary({
        entitlement: null,
        subscription: null,
        locale: "en",
        t,
      }),
    ).toEqual({ compactLabel: "Free", line: "Free" });
  });

  test("formats active renewal and cancellation", () => {
    const entitlement = deriveEntitlement({
      subscriptionStatus: "active",
    });

    expect(
      buildPlanSummary({
        entitlement,
        subscription: {
          productKey: "proMonthly",
          productName: null,
          cancelAtPeriodEnd: false,
          currentPeriodEnd: "2027-03-01T00:00:00.000Z",
          endsAt: null,
        },
        locale: "en-US",
        t,
      }).compactLabel,
    ).toBe("Pro");

    expect(
      buildPlanSummary({
        entitlement,
        subscription: {
          productKey: "proYearly",
          productName: null,
          cancelAtPeriodEnd: true,
          currentPeriodEnd: "2027-03-01T00:00:00.000Z",
          endsAt: "2027-03-01T00:00:00.000Z",
        },
        locale: "en-US",
        t,
      }).line,
    ).toContain("cancels");
  });

  test("formats a signed-in user without a plan", () => {
    const entitlement = deriveEntitlement({ subscriptionStatus: null });
    expect(
      buildPlanSummary({
        entitlement,
        subscription: null,
        locale: "en",
        t,
      }),
    ).toEqual({
      compactLabel: "Free",
      line: "Free — lists stay in this browser",
    });
  });
});
