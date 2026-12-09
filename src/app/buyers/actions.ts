"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { buyerSchema, type BuyerFormInput } from "@/lib/domain/outreach";
import type { ActionResult } from "@/app/assessments/actions";

/** 바이어 등록(id=null) 또는 수정 */
export async function saveBuyer(id: string | null, raw: BuyerFormInput): Promise<ActionResult> {
  if (!isDatabaseConfigured) return { ok: false, errors: ["데이터베이스가 연결되지 않았습니다."] };
  const parsed = buyerSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: parsed.error.issues.map((i) => i.message) };

  const dup = await prisma.buyer.findFirst({
    where: { companyName: parsed.data.companyName, ...(id ? { NOT: { id } } : {}) },
    select: { id: true },
  });
  if (dup) return { ok: false, errors: ["같은 회사명의 바이어가 이미 있습니다."] };

  if (id) await prisma.buyer.update({ where: { id }, data: parsed.data });
  else await prisma.buyer.create({ data: parsed.data });

  revalidatePath("/buyers");
  redirect("/buyers");
}
