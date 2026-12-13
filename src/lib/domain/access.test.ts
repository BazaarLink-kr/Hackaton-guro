import { describe, expect, it } from "vitest";
import {
  DEMO_READONLY_MESSAGE,
  inviteCodeMatches,
  isDemoEmail,
  planMembership,
  safeNextPath,
  signupSchema,
  writeBlockReason,
} from "./access";

describe("inviteCodeMatches", () => {
  it("accepts the configured code, ignoring surrounding spaces", () => {
    expect(inviteCodeMatches("abc", "abc")).toBe(true);
    expect(inviteCodeMatches(" abc ", "abc")).toBe(true);
  });
  it("rejects a different code", () => {
    expect(inviteCodeMatches("abd", "abc")).toBe(false);
  });
  it("rejects everyone when no code is configured (empty never equals empty)", () => {
    expect(inviteCodeMatches("", "")).toBe(false);
    expect(inviteCodeMatches(undefined, undefined)).toBe(false);
    expect(inviteCodeMatches("abc", "")).toBe(false);
    expect(inviteCodeMatches("  ", "  ")).toBe(false);
  });
});

describe("planMembership", () => {
  it("creates a seller company when signup metadata carries a valid code", () => {
    expect(planMembership({ companyName: "A사", sellerKind: "BRAND", inviteCode: "c" }, "c")).toEqual({
      kind: "create",
      name: "A사",
      sellerKind: "BRAND",
    });
  });
  it("trims the company name", () => {
    expect(planMembership({ companyName: "  A사 ", sellerKind: "MANUFACTURER", inviteCode: "c" }, "c")).toEqual({
      kind: "create",
      name: "A사",
      sellerKind: "MANUFACTURER",
    });
  });
  it("sends to onboarding on a wrong code, unknown kind, blank name or missing metadata", () => {
    expect(planMembership({ companyName: "A사", sellerKind: "BRAND", inviteCode: "x" }, "c")).toEqual({ kind: "onboarding" });
    expect(planMembership({ companyName: "A사", sellerKind: "BUYER", inviteCode: "c" }, "c")).toEqual({ kind: "onboarding" });
    expect(planMembership({ companyName: "  ", sellerKind: "BRAND", inviteCode: "c" }, "c")).toEqual({ kind: "onboarding" });
    expect(planMembership(null, "c")).toEqual({ kind: "onboarding" });
    expect(planMembership(undefined, "c")).toEqual({ kind: "onboarding" });
  });
});

describe("writeBlockReason", () => {
  it("blocks writes for the demo company only", () => {
    expect(writeBlockReason({ isDemo: true })).toBe(DEMO_READONLY_MESSAGE);
    expect(writeBlockReason({ isDemo: false })).toBeNull();
  });
});

describe("isDemoEmail", () => {
  it("matches the configured demo address regardless of case and spaces", () => {
    expect(isDemoEmail("Demo@Example.com ", "demo@example.com")).toBe(true);
    expect(isDemoEmail("friend@example.com", "demo@example.com")).toBe(false);
  });
  it("never matches when the demo address is not configured", () => {
    expect(isDemoEmail("", undefined)).toBe(false);
    expect(isDemoEmail("", "")).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("keeps an in-app path with its query", () => {
    expect(safeNextPath("/buyers?x=1")).toBe("/buyers?x=1");
  });
  it("falls back to / for external, protocol-relative, backslash or empty targets", () => {
    expect(safeNextPath("https://evil.com")).toBe("/");
    expect(safeNextPath("//evil.com")).toBe("/");
    expect(safeNextPath("/\\evil.com")).toBe("/");
    expect(safeNextPath("buyers")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath(undefined)).toBe("/");
  });
  it("rejects control characters browsers strip before resolving (/<TAB>/evil.com)", () => {
    expect(safeNextPath("/\t/evil.com")).toBe("/");
    expect(safeNextPath("/\n/evil.com")).toBe("/");
    expect(safeNextPath("/\r//evil.com")).toBe("/");
    expect(safeNextPath("/buyers\u0000")).toBe("/");
  });
});

describe("signupSchema", () => {
  const valid = { email: "a@b.co", password: "12345678", name: "n", companyName: "c", sellerKind: "BRAND", inviteCode: "x" };
  it("accepts a complete signup", () => {
    expect(signupSchema.safeParse(valid).success).toBe(true);
  });
  it("rejects a password shorter than 8", () => {
    expect(signupSchema.safeParse({ ...valid, password: "1234567" }).success).toBe(false);
  });
  it("rejects an unknown seller kind", () => {
    expect(signupSchema.safeParse({ ...valid, sellerKind: "BUYER" }).success).toBe(false);
  });
});
