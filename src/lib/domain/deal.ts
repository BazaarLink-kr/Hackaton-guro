/**
 * 5~6단계 — 견적·거래 조건, 발주·대금 회수.
 * 모든 수치는 사용자가 입력한 값만 쓴다. 빈 값은 null로 저장하고 화면에서는 "미입력"으로 표시.
 */
import { z } from "zod";

export const CURRENCIES = ["JPY", "USD", "KRW"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const QUOTE_STATUSES = ["DRAFT", "SENT", "ACCEPTED", "REJECTED"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
export const QUOTE_LABEL: Record<QuoteStatus, string> = {
  DRAFT: "작성 중",
  SENT: "제시함",
  ACCEPTED: "수락",
  REJECTED: "불발",
};

const MONEY_FMT: Record<Currency, Intl.NumberFormat> = {
  // 엔·원도 입력한 소수(최대 2자리)를 그대로 보여준다 — 반올림해 다른 금액처럼 보이지 않게
  JPY: new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY", maximumFractionDigits: 2 }),
  USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
  KRW: new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW", maximumFractionDigits: 2 }),
};

export function formatMoney(amount: number | null, currency: string): string {
  if (amount === null) return "미입력";
  const f = MONEY_FMT[currency as Currency];
  return f ? f.format(amount) : `${amount.toLocaleString()} ${currency}`;
}

// ───────── 입력 파싱 (폼 문자열 → 값, 빈 값은 null) ─────────

const blankToNull = (v: unknown) => (v === "" || v === undefined ? null : v);

/** 필수 숫자: 빈 값은 '입력하세요' 오류 (coerce는 null을 0으로 바꿔 최솟값 오류가 대신 나므로 쓰지 않음) */
const requiredNumber = (message: string) =>
  z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? undefined : typeof v === "string" ? Number(v) : v),
    z.number(message),
  );

/** 0 이상 숫자 (소수 2자리까지) */
export const optAmount = z.preprocess(
  blankToNull,
  z.coerce
    .number("숫자를 입력하세요.")
    .min(0, "0 이상이어야 합니다.")
    .transform((n) => Math.round(n * 100) / 100)
    .nullable(),
);
export const optInt = z.preprocess(blankToNull, z.coerce.number("숫자를 입력하세요.").int("정수를 입력하세요.").min(0).nullable());
export const optDate = z.preprocess(
  blankToNull,
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "날짜 형식(YYYY-MM-DD)을 확인하세요.")
    .nullable(),
);
export const optText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" ? v.trim() : v), z.string().max(max).nullish().transform((v) => (v ? v : null)));

export const quoteSchema = z.object({
  outreachId: z.string().min(1),
  unitPrice: optAmount,
  currency: z.enum(CURRENCIES),
  moq: optInt,
  leadTimeDays: optInt,
  incoterms: optText(50),
  validUntil: optDate,
  status: z.enum(QUOTE_STATUSES),
  note: optText(2000),
});
export type QuoteFormInput = z.input<typeof quoteSchema>;

/** YYYY-MM-DD → @db.Date 저장값 (UTC 자정) */
export const toDbDate = (d: string | null) => (d ? new Date(`${d}T00:00:00Z`) : null);

// ───────── 6단계: 발주·대금 회수 ─────────

export const PAYMENT_STATUSES = ["PENDING", "INVOICED", "PARTIALLY_PAID", "PAID", "OVERDUE"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  PENDING: "청구 전",
  INVOICED: "청구됨",
  PARTIALLY_PAID: "일부 입금",
  PAID: "입금 완료",
  OVERDUE: "연체",
};

export type PaymentInput = {
  invoiceAmount: number | null;
  /** YYYY-MM-DD */
  invoicedAt: string | null;
  dueDate: string | null;
  receipts: { amount: number }[];
};

export type PaymentSummary = {
  status: PaymentStatus;
  paid: number;
  /** 청구액을 모르면 null */
  outstanding: number | null;
};

/**
 * 저장하지 않고 청구·입금·기한에서 파생 (수치와 상태가 어긋나지 않게).
 * 청구액·청구일이 모두 없으면 청구 전, 입금 합계 ≥ 청구액이면 완료,
 * 기한이 오늘보다 이전인데 미수금이 남으면 연체, 일부라도 입금되면 일부 입금.
 */
export function derivePayment(p: PaymentInput, today: string): PaymentSummary {
  const paid = Math.round(p.receipts.reduce((s, r) => s + r.amount, 0) * 100) / 100;
  const outstanding = p.invoiceAmount === null ? null : Math.max(0, Math.round((p.invoiceAmount - paid) * 100) / 100);
  const invoiced = p.invoiceAmount !== null || p.invoicedAt !== null;

  let status: PaymentStatus;
  if (!invoiced) status = paid > 0 ? "PARTIALLY_PAID" : "PENDING";
  else if (outstanding === 0) status = "PAID";
  else if (p.dueDate && p.dueDate < today) status = "OVERDUE";
  else if (paid > 0) status = "PARTIALLY_PAID";
  else status = "INVOICED";
  return { status, paid, outstanding };
}

export const orderSchema = z.object({
  outreachId: z.string().min(1),
  quoteId: z.preprocess(blankToNull, z.string().nullable()),
  quantity: requiredNumber("수량을 입력하세요.").pipe(z.number().int("수량은 정수입니다.").min(1, "수량은 1 이상입니다.")),
  unitPrice: optAmount,
  currency: z.enum(CURRENCIES),
  orderedAt: z.preprocess(blankToNull, z.string("발주일을 입력하세요.").regex(/^\d{4}-\d{2}-\d{2}$/, "발주일 형식을 확인하세요.")),
  shippedAt: optDate,
  invoiceAmount: optAmount,
  invoicedAt: optDate,
  dueDate: optDate,
  note: optText(2000),
});
export type OrderFormInput = z.input<typeof orderSchema>;

export const receiptSchema = z.object({
  orderId: z.string().min(1),
  amount: requiredNumber("입금액을 입력하세요.").pipe(z.number().positive("입금액은 0보다 커야 합니다.")),
  receivedAt: z.preprocess(blankToNull, z.string("입금일을 입력하세요.").regex(/^\d{4}-\d{2}-\d{2}$/, "입금일 형식을 확인하세요.")),
  note: optText(500),
});
export type ReceiptFormInput = z.input<typeof receiptSchema>;

export type ReceivableTotals = {
  currency: string;
  orders: number;
  /** 청구액이 입력된 발주만 합산 */
  invoiced: number;
  paid: number;
  outstanding: number;
  overdue: number;
  /** 청구액 미입력 발주 수 (합계에서 빠짐) */
  missingInvoice: number;
};

/** 통화별 청구·회수·미수 합계 (통화가 다르면 합치지 않는다) */
export function summarizeReceivables(orders: (PaymentInput & { currency: string })[], today: string): ReceivableTotals[] {
  const map = new Map<string, ReceivableTotals>();
  for (const o of orders) {
    const t =
      map.get(o.currency) ??
      ({ currency: o.currency, orders: 0, invoiced: 0, paid: 0, outstanding: 0, overdue: 0, missingInvoice: 0 } as ReceivableTotals);
    const p = derivePayment(o, today);
    t.orders += 1;
    t.paid += p.paid;
    if (o.invoiceAmount === null) t.missingInvoice += 1;
    else {
      t.invoiced += o.invoiceAmount;
      t.outstanding += p.outstanding ?? 0;
    }
    if (p.status === "OVERDUE") t.overdue += 1;
    map.set(o.currency, t);
  }
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return [...map.values()].map((t) => ({ ...t, invoiced: r2(t.invoiced), paid: r2(t.paid), outstanding: r2(t.outstanding) }));
}
