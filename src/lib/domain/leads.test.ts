import { describe, expect, it } from "vitest";
import { buyerLeadSchema, inviteRequestSchema, inviteFieldErrorKo, isRecentDuplicate, leadFieldErrorJa, planConnection, BUYER_STEPS, INVITE_STEPS, firstStepWithField } from "./leads";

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

describe("leadFieldErrorJa", () => {
  it("maps buyer field paths to Japanese messages", () => {
    expect(leadFieldErrorJa("companyName")).toBe("「会社名」を確認してください。");
    expect(leadFieldErrorJa("categories")).toBe("「関心カテゴリ」を1つ以上選んでください。");
    expect(leadFieldErrorJa("consentShare")).toBe("販売者への提供への同意が必要です。");
  });
});

describe("inviteFieldErrorKo", () => {
  it("maps seller field paths to Korean messages", () => {
    expect(inviteFieldErrorKo("email")).toBe("이메일 주소를 확인하세요.");
    expect(inviteFieldErrorKo("consent")).toBe("개인정보 수집·이용에 동의해 주세요.");
    expect(inviteFieldErrorKo("unknown")).toBe("입력 내용을 확인하세요.");
  });
});

describe("planConnection", () => {
  it("rejects without share consent", () =>
    expect(planConnection({ alreadyLinked: false, existingBuyerId: null, consentShare: false })).toEqual({ kind: "reject", reason: "판매자 제공 동의가 없는 접수입니다." }));
  it("is a no-op when already linked to that seller", () =>
    expect(planConnection({ alreadyLinked: true, existingBuyerId: "b1", consentShare: true })).toEqual({ kind: "noop" }));
  it("links to the seller's existing buyer with the same company name", () =>
    expect(planConnection({ alreadyLinked: false, existingBuyerId: "b1", consentShare: true })).toEqual({ kind: "link-existing", buyerId: "b1" }));
  it("creates a buyer otherwise", () =>
    expect(planConnection({ alreadyLinked: false, existingBuyerId: null, consentShare: true })).toEqual({ kind: "create" }));
});

describe("firstStepWithField", () => {
  it("finds the contact step for an email error", () => expect(firstStepWithField(BUYER_STEPS, ["email"])).toBe(1));
  it("returns the earliest step among several fields", () => expect(firstStepWithField(BUYER_STEPS, ["consentShare", "categories"])).toBe(2));
  it("is -1 when no field matches", () => expect(firstStepWithField(INVITE_STEPS, [])).toBe(-1));
});

describe("wizard steps", () => {
  it("every schema field belongs to exactly one step", () => {
    expect(BUYER_STEPS.flatMap((s) => s.fields).sort()).toEqual(
      ["categories", "channelType", "companyName", "conditionNote", "consentMail", "consentShare", "contactName", "email", "phone"]);
    expect(INVITE_STEPS.flatMap((s) => s.fields).sort()).toEqual(["companyName", "consent", "contactName", "email", "message", "phone", "sellerKind"]);
  });
});
