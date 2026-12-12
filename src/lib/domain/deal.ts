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
  JPY: new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }),
  USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
  KRW: new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW" }),
};

export function formatMoney(amount: number | null, currency: string): string {
  if (amount === null) return "미입력";
  const f = MONEY_FMT[currency as Currency];
  return f ? f.format(amount) : `${amount.toLocaleString()} ${currency}`;
}

// ───────── 입력 파싱 (폼 문자열 → 값, 빈 값은 null) ─────────

const blankToNull = (v: unknown) => (v === "" || v === undefined ? null : v);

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
