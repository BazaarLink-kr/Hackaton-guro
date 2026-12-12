import { describe, expect, it } from "vitest";
import { formatMoney, quoteSchema } from "./deal";

describe("quoteSchema", () => {
  const base = { outreachId: "o1", currency: "JPY", status: "DRAFT" } as const;

  it("빈 값은 null, 숫자 문자열은 숫자로", () => {
    const q = quoteSchema.parse({ ...base, unitPrice: "1280.555", moq: "300", leadTimeDays: "", incoterms: " FOB ", validUntil: "" });
    expect(q).toMatchObject({ unitPrice: 1280.56, moq: 300, leadTimeDays: null, incoterms: "FOB", validUntil: null, note: null });
  });

  it("음수·소수 MOQ·잘못된 날짜는 거부", () => {
    expect(quoteSchema.safeParse({ ...base, unitPrice: "-1" }).success).toBe(false);
    expect(quoteSchema.safeParse({ ...base, moq: "1.5" }).success).toBe(false);
    expect(quoteSchema.safeParse({ ...base, validUntil: "12/31" }).success).toBe(false);
    expect(quoteSchema.safeParse({ ...base, unitPrice: "abc" }).success).toBe(false);
  });
});

describe("formatMoney", () => {
  it("미입력과 통화 표기", () => {
    expect(formatMoney(null, "JPY")).toBe("미입력");
    expect(formatMoney(1280, "JPY")).toContain("1,280");
    expect(formatMoney(12.5, "USD")).toBe("$12.50");
  });
});
