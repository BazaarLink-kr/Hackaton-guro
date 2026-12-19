import { describe, expect, it } from "vitest";
import { buyerLeadSchema, inviteRequestSchema, inviteFieldErrorKo, isRecentDuplicate, leadFieldErrorJa, planConnection, BUYER_STEPS, INVITE_STEPS, firstStepWithField, suitableSellers } from "./leads";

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

describe("suitableSellers", () => {
  const sellers = [
    { id: "o1", name: "나사", products: [{ category: "skincare", verified: false }] },
    { id: "o2", name: "가사", products: [{ category: "skincare", verified: true }, { category: "cleansing", verified: true }, { category: "makeup", verified: true }] },
    { id: "o3", name: "다사", products: [{ category: "makeup", verified: true }] },
    { id: "o4", name: "라사", products: [{ category: "cleansing", verified: true }] },
    { id: "o5", name: "마사", products: [] },
  ];

  it("관심 카테고리와 겹치는 판매자만, 이미 연결된 회사는 빼고, 검증 수 많은 순", () => {
    const r = suitableSellers({ categories: ["skincare", "cleansing"], linkedOrgIds: ["o4"] }, sellers);
    expect(r).toEqual([
      { id: "o2", name: "가사", matchedCategories: ["skincare", "cleansing"], verifiedCount: 2 },
      { id: "o1", name: "나사", matchedCategories: ["skincare"], verifiedCount: 0 },
    ]);
  });

  it("검증 수가 같으면 이름순, 겹치는 판매자가 없으면 빈 배열", () => {
    const two = [
      { id: "b", name: "하사", products: [{ category: "skincare", verified: true }] },
      { id: "a", name: "가사", products: [{ category: "skincare", verified: true }] },
    ];
    expect(suitableSellers({ categories: ["skincare"], linkedOrgIds: [] }, two).map((s) => s.id)).toEqual(["a", "b"]);
    expect(suitableSellers({ categories: ["mask_special"], linkedOrgIds: [] }, sellers)).toEqual([]);
  });
});