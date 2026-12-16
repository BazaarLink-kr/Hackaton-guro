import { describe, expect, it } from "vitest";
import { buyerLeadSchema, inviteRequestSchema, isRecentDuplicate } from "./leads";

describe("inviteRequestSchema", () => {
  const ok = { companyName: " A사 ", contactName: "홍길동", email: "a@b.co", sellerKind: "BRAND", consent: "on" };
  it("trims and nulls empty optionals", () => {
    expect(inviteRequestSchema.parse({ ...ok, phone: "", message: "" })).toEqual({
      companyName: "A사",
      contactName: "홍길동",
      email: "a@b.co",
      phone: null,
      sellerKind: "BRAND",
      message: null,
    });
  });
  it("requires consent, valid email, known seller kind", () => {
    expect(inviteRequestSchema.safeParse({ ...ok, consent: undefined }).success).toBe(false);
    expect(inviteRequestSchema.safeParse({ ...ok, email: "x" }).success).toBe(false);
    expect(inviteRequestSchema.safeParse({ ...ok, sellerKind: "BUYER" }).success).toBe(false);
  });
});

describe("buyerLeadSchema", () => {
  const ok = {
    companyName: "東京商事",
    contactName: "山田",
    email: "y@t.jp",
    channelType: "WHOLESALER",
    categories: ["skincare"],
    consentMail: "on",
    consentShare: "on",
  };
  it("accepts a valid lead", () => expect(buyerLeadSchema.safeParse(ok).success).toBe(true));
  it("rejects empty or unknown categories and missing either consent", () => {
    expect(buyerLeadSchema.safeParse({ ...ok, categories: [] }).success).toBe(false);
    expect(buyerLeadSchema.safeParse({ ...ok, categories: ["food"] }).success).toBe(false);
    expect(buyerLeadSchema.safeParse({ ...ok, consentShare: undefined }).success).toBe(false);
    expect(buyerLeadSchema.safeParse({ ...ok, consentMail: undefined }).success).toBe(false);
  });
});

describe("isRecentDuplicate", () => {
  const now = new Date("2026-12-16T12:00:00Z");
  it("is a duplicate within 24h only", () => {
    expect(isRecentDuplicate(new Date("2026-12-16T00:00:00Z"), now)).toBe(true);
    expect(isRecentDuplicate(new Date("2026-12-15T11:59:00Z"), now)).toBe(false);
    expect(isRecentDuplicate(null, now)).toBe(false);
  });
});
