"use server";

import { revalidatePath } from "next/cache";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { quoteSchema, toDbDate, type QuoteFormInput } from "@/lib/domain/deal";
import type { ActionResult } from "@/app/assessments/actions";

const DB_ERROR: ActionResult = { ok: false, errors: ["데이터베이스가 연결되지 않았습니다."] };
const issues = (e: { issues: { message: string }[] }) => [...new Set(e.issues.map((i) => i.message))];

/** 견적 등록(id=null) 또는 수정 */
export async function saveQuote(id: string | null, raw: QuoteFormInput): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const parsed = quoteSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: issues(parsed.error) };
  const { outreachId, validUntil, ...rest } = parsed.data;

  const data = { ...rest, validUntil: toDbDate(validUntil) };
  if (id) await prisma.quote.update({ where: { id, outreachId }, data });
  else await prisma.quote.create({ data: { outreachId, ...data } });

  revalidatePath(`/outreach/${outreachId}`);
  return { ok: true, message: id ? "견적을 수정했습니다." : "견적을 추가했습니다." };
}
