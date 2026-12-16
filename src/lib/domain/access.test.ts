import { describe, expect, it } from "vitest";
import {
  DEMO_READONLY_MESSAGE,
  INVITE_CODE_ERROR,
  INVITE_CODE_REQUIRED,
  inviteCodeMatches,
  inviteConfigFromEnv,
  inviteError,
  isDemoEmail,
  landingRewrite,
  planMembership,
  safeNextPath,
  signupSchema,
  writeBlockReason,
} from "./access";

describe("landingRewrite", () => {
  it("serves the landing only to signed-out visitors of /", () => {
    expect(landingRewrite("/", false)).toBe(true);
    expect(landingRewrite("/", true)).toBe(false);
    expect(landingRewrite("/products", false)).toBe(false);
    expect(landingRewrite("/welcome", false)).toBe(false);
  });
});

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

describe("inviteConfigFromEnv", () => {
  it("is closed unless SIGNUP_OPEN is exactly true (case and spaces ignored)", () => {
    expect(inviteConfigFromEnv({ SIGNUP_INVITE_CODE: "c" })).toEqual({ code: "c", open: false });
    expect(inviteConfigFromEnv({ SIGNUP_OPEN: " TRUE " }).open).toBe(true);
    expect(inviteConfigFromEnv({ SIGNUP_OPEN: "1" }).open).toBe(false);
    expect(inviteConfigFromEnv({ SIGNUP_OPEN: "" }).open).toBe(false);
  });
});

describe("inviteError", () => {
  const closed = { code: "c", open: false };
  it("asks for a code when signup is closed and none was typed", () => {
    expect(inviteError("  ", closed)).toBe(INVITE_CODE_REQUIRED);
  });
  it("rejects a wrong code and accepts the right one", () => {
    expect(inviteError("x", closed)).toBe(INVITE_CODE_ERROR);
    expect(inviteError(" c ", closed)).toBeNull();
  });
  it("lets everyone through when signup is open, with or without a code", () => {
    expect(inviteError("", { code: undefined, open: true })).toBeNull();
    expect(inviteError("anything", { code: "c", open: true })).toBeNull();
  });
  it("stays closed when no code is configured and signup is not open", () => {
    expect(inviteError("", { code: undefined, open: false })).toBe(INVITE_CODE_REQUIRED);
    expect(inviteError("x", { code: "", open: false })).toBe(INVITE_CODE_ERROR);
  });
});

describe("planMembership", () => {
  it("creates a seller company when signup metadata carries a valid code", () => {
    expect(planMembership({ companyName: "A사", sellerKind: "BRAND", inviteCode: "c" }, { code: "c", open: false })).toEqual({
      kind: "create",
      name: "A사",
      sellerKind: "BRAND",
    });
  });
  it("trims the company name", () => {
    expect(planMembership({ companyName: "  A사 ", sellerKind: "MANUFACTURER", inviteCode: "c" }, { code: "c", open: false })).toEqual({
      kind: "create",
      name: "A사",
      sellerKind: "MANUFACTURER",
    });
  });
  it("sends to onboarding on a wrong code, unknown kind, blank name or missing metadata", () => {
    expect(planMembership({ companyName: "A사", sellerKind: "BRAND", inviteCode: "x" }, { code: "c", open: false })).toEqual({ kind: "onboarding" });
    expect(planMembership({ companyName: "A사", sellerKind: "BUYER", inviteCode: "c" }, { code: "c", open: false })).toEqual({ kind: "onboarding" });
    expect(planMembership({ companyName: "  ", sellerKind: "BRAND", inviteCode: "c" }, { code: "c", open: false })).toEqual({ kind: "onboarding" });
    expect(planMembership(null, { code: "c", open: false })).toEqual({ kind: "onboarding" });
    expect(planMembership(undefined, { code: "c", open: false })).toEqual({ kind: "onboarding" });
  });
  it("attaches the demo account to the demo company instead of creating one or onboarding", () => {
    expect(planMembership(null, { code: "c", open: false }, { isDemo: true })).toEqual({ kind: "demo" });
    expect(planMembership({ companyName: "A사", sellerKind: "BRAND", inviteCode: "c" }, { code: "c", open: false }, { isDemo: true })).toEqual({
      kind: "demo",
    });
  });
  it("creates the company without a code when signup is open", () => {
    expect(planMembership({ companyName: "A사", sellerKind: "BRAND" }, { code: undefined, open: true })).toEqual({
      kind: "create",
      name: "A사",
      sellerKind: "BRAND",
    });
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
  it("leaves the invite code check to inviteError (blank code still parses)", () => {
    expect(signupSchema.safeParse({ ...valid, inviteCode: "" }).success).toBe(true);
  });
});
