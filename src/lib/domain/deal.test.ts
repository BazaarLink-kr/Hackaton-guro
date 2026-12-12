import { describe, expect, it } from "vitest";
import { derivePayment, formatMoney, orderSchema, quoteSchema, receiptSchema, summarizeReceivables } from "./deal";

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
    expect(formatMoney(1280.5, "JPY")).toContain("1,280.5");
  });
});

describe("derivePayment", () => {
  const today = "2026-12-12";
  const inv = (extra: Partial<Parameters<typeof derivePayment>[0]> = {}) => ({
    invoiceAmount: 100000,
    invoicedAt: "2026-12-01",
    dueDate: "2026-12-31",
    receipts: [],
    ...extra,
  });

  it("청구 전 / 청구됨 / 일부 입금 / 완료", () => {
    expect(derivePayment(inv({ invoiceAmount: null, invoicedAt: null }), today).status).toBe("PENDING");
    expect(derivePayment(inv(), today)).toEqual({ status: "INVOICED", paid: 0, outstanding: 100000 });
    expect(derivePayment(inv({ receipts: [{ amount: 40000 }] }), today)).toEqual({ status: "PARTIALLY_PAID", paid: 40000, outstanding: 60000 });
    expect(derivePayment(inv({ receipts: [{ amount: 60000 }, { amount: 40000 }] }), today).status).toBe("PAID");
  });

  it("기한 경과 + 미수금이면 연체, 완납이면 기한 지나도 완료", () => {
    expect(derivePayment(inv({ dueDate: "2026-12-11", receipts: [{ amount: 10 }] }), today).status).toBe("OVERDUE");
    expect(derivePayment(inv({ dueDate: "2026-12-12" }), today).status).toBe("INVOICED");
    expect(derivePayment(inv({ dueDate: "2026-12-01", receipts: [{ amount: 100000 }] }), today).status).toBe("PAID");
  });

  it("청구액을 모르면 미수금 null, 완료 판정 안 함", () => {
    const r = derivePayment(inv({ invoiceAmount: null, receipts: [{ amount: 5000 }] }), today);
    expect(r).toEqual({ status: "PARTIALLY_PAID", paid: 5000, outstanding: null });
  });
});

describe("orderSchema / receiptSchema", () => {
  it("수량·발주일 필수", () => {
    const base = { outreachId: "o", currency: "JPY" } as const;
    expect(orderSchema.safeParse({ ...base, quantity: "", orderedAt: "2026-12-01" }).success).toBe(false);
    expect(orderSchema.safeParse({ ...base, quantity: "100", orderedAt: "" }).success).toBe(false);
    expect(orderSchema.parse({ ...base, quantity: "100", orderedAt: "2026-12-01", quoteId: "" })).toMatchObject({
      quantity: 100,
      quoteId: null,
      invoiceAmount: null,
    });
  });
  it("빈 필수 숫자는 '입력하세요' 메시지 (0으로 바뀌어 최솟값 오류가 나지 않게)", () => {
    const msg = (r: { success: boolean; error?: { issues: { message: string }[] } }) => r.error?.issues.map((i) => i.message) ?? [];
    expect(msg(orderSchema.safeParse({ outreachId: "o", currency: "JPY", quantity: "", orderedAt: "" }))).toEqual(
      expect.arrayContaining(["수량을 입력하세요.", "발주일을 입력하세요."]),
    );
    expect(msg(orderSchema.safeParse({ outreachId: "o", currency: "JPY", quantity: "0", orderedAt: "2026-12-01" }))).toEqual(["수량은 1 이상입니다."]);
    expect(msg(orderSchema.safeParse({ outreachId: "o", currency: "JPY", quantity: "abc", orderedAt: "2026-12-01" }))).toEqual(["수량을 입력하세요."]);
    expect(msg(receiptSchema.safeParse({ orderId: "x", amount: "", receivedAt: "2026-12-01" }))).toEqual(["입금액을 입력하세요."]);
  });

  it("입금액은 양수", () => {
    expect(receiptSchema.safeParse({ orderId: "x", amount: "0", receivedAt: "2026-12-01" }).success).toBe(false);
    expect(receiptSchema.parse({ orderId: "x", amount: "1500", receivedAt: "2026-12-01" }).amount).toBe(1500);
  });
});

describe("summarizeReceivables", () => {
  it("통화별로 나눠 합산, 청구액 미입력은 별도 집계", () => {
    const t = summarizeReceivables(
      [
        { currency: "JPY", invoiceAmount: 100000, invoicedAt: null, dueDate: "2026-12-01", receipts: [{ amount: 30000 }] },
        { currency: "JPY", invoiceAmount: null, invoicedAt: null, dueDate: null, receipts: [{ amount: 5000 }] },
        { currency: "USD", invoiceAmount: 500, invoicedAt: null, dueDate: null, receipts: [] },
      ],
      "2026-12-12",
    );
    expect(t).toEqual([
      { currency: "JPY", orders: 2, invoiced: 100000, paid: 35000, outstanding: 70000, overdue: 1, missingInvoice: 1 },
      { currency: "USD", orders: 1, invoiced: 500, paid: 0, outstanding: 500, overdue: 0, missingInvoice: 0 },
    ]);
  });
});
