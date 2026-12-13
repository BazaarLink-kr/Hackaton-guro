"use server";

import { revalidatePath } from "next/cache";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import {
  orderSchema,
  quoteSchema,
  receiptSchema,
  toDbDate,
  type OrderFormInput,
  type QuoteFormInput,
  type ReceiptFormInput,
} from "@/lib/domain/deal";
import type { ActionResult } from "@/app/(app)/assessments/actions";
import { requireWritable } from "@/lib/auth";
import { NOT_FOUND_MESSAGE } from "@/lib/domain/access";
import { orderScope, paymentScope } from "@/lib/org-scope";
import { owns } from "@/lib/ownership";

const NOT_FOUND: ActionResult = { ok: false, errors: [NOT_FOUND_MESSAGE] };

const DB_ERROR: ActionResult = { ok: false, errors: ["데이터베이스가 연결되지 않았습니다."] };
const issues = (e: { issues: { message: string }[] }) => [...new Set(e.issues.map((i) => i.message))];

/** 견적 등록(id=null) 또는 수정 */
export async function saveQuote(id: string | null, raw: QuoteFormInput): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  const parsed = quoteSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: issues(parsed.error) };
  const { outreachId, validUntil, ...rest } = parsed.data;
  if (!(await owns.outreach(auth.ctx.orgId, outreachId))) return NOT_FOUND;

  const data = { ...rest, validUntil: toDbDate(validUntil) };
  if (id) await prisma.quote.update({ where: { id, outreachId }, data });
  else await prisma.quote.create({ data: { outreachId, ...data } });

  revalidatePath(`/outreach/${outreachId}`);
  return { ok: true, message: id ? "견적을 수정했습니다." : "견적을 추가했습니다." };
}

function revalidateDeal(outreachId: string) {
  revalidatePath(`/outreach/${outreachId}`);
  revalidatePath("/orders");
  revalidatePath("/");
}

/** 발주 등록(id=null) 또는 수정 */
export async function saveOrder(id: string | null, raw: OrderFormInput): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  const parsed = orderSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: issues(parsed.error) };
  const { outreachId, quoteId, orderedAt, shippedAt, invoicedAt, dueDate, ...rest } = parsed.data;
  if (!(await owns.outreach(auth.ctx.orgId, outreachId))) return NOT_FOUND;

  if (quoteId) {
    const q = await prisma.quote.findFirst({ where: { id: quoteId, outreachId }, select: { id: true } });
    if (!q) return { ok: false, errors: ["이 제안의 견적이 아닙니다."] };
  }
  const data = {
    ...rest,
    quoteId,
    orderedAt: toDbDate(orderedAt)!,
    shippedAt: toDbDate(shippedAt),
    invoicedAt: toDbDate(invoicedAt),
    dueDate: toDbDate(dueDate),
  };
  if (id) await prisma.order.update({ where: { id, outreachId }, data });
  else await prisma.order.create({ data: { outreachId, ...data } });

  revalidateDeal(outreachId);
  return { ok: true, message: id ? "발주를 수정했습니다." : "발주를 추가했습니다." };
}

/** 입금 1건 추가 */
export async function addReceipt(raw: ReceiptFormInput): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  const parsed = receiptSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: issues(parsed.error) };
  const { orderId, receivedAt, ...rest } = parsed.data;

  const order = await prisma.order.findFirst({ where: { id: orderId, ...orderScope(auth.ctx.orgId) }, select: { outreachId: true } });
  if (!order) return NOT_FOUND;
  await prisma.paymentRecord.create({ data: { orderId, receivedAt: toDbDate(receivedAt)!, ...rest } });

  revalidateDeal(order.outreachId);
  return { ok: true, message: "입금을 기록했습니다." };
}

/** 잘못 기록한 입금 삭제 */
export async function deleteReceipt(id: string): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  const r = await prisma.paymentRecord.findFirst({
    where: { id, ...paymentScope(auth.ctx.orgId) },
    select: { order: { select: { outreachId: true } } },
  });
  if (!r) return NOT_FOUND;
  await prisma.paymentRecord.delete({ where: { id } });
  revalidateDeal(r.order.outreachId);
  return { ok: true, message: "삭제했습니다." };
}
