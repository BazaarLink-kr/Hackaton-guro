"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { COMPLIANCE_ITEM_KEYS, COMPLIANCE_STATUSES } from "@/lib/domain/compliance";
import type { ActionResult } from "@/app/(app)/assessments/actions";
import { requireWritable } from "@/lib/auth";
import { NOT_FOUND_MESSAGE } from "@/lib/domain/access";
import { owns } from "@/lib/ownership";

const schema = z.object({
  productId: z.string().min(1),
  item: z.string().refine((v) => COMPLIANCE_ITEM_KEYS.includes(v), "알 수 없는 점검 항목입니다."),
  status: z.enum(COMPLIANCE_STATUSES),
  note: z
    .string()
    .trim()
    .max(1000)
    .nullish()
    .transform((v) => (v ? v : null)),
});

/** 점검 항목 하나의 상태·메모 저장 (제품 단위, 없으면 생성) */
export async function saveComplianceCheck(raw: z.input<typeof schema>): Promise<ActionResult> {
  if (!isDatabaseConfigured) return { ok: false, errors: ["데이터베이스가 연결되지 않았습니다."] };
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: parsed.error.issues.map((i) => i.message) };
  const { productId, item, status, note } = parsed.data;
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  if (!(await owns.product(auth.ctx.orgId, productId))) return { ok: false, errors: [NOT_FOUND_MESSAGE] };

  const data = { status, note, checkedAt: status === "PENDING" ? null : new Date() };
  await prisma.complianceCheck.upsert({
    where: { productId_item: { productId, item } },
    update: data,
    create: { productId, item, ...data },
  });

  revalidatePath("/", "layout");
  return { ok: true, message: "저장했습니다." };
}
