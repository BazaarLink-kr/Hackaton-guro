"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { productSchema, validateProduct, type ProductFormInput } from "@/lib/domain/types";
import type { ActionResult } from "@/app/(app)/assessments/actions";
import { requireWritable } from "@/lib/auth";
import { NOT_FOUND_MESSAGE } from "@/lib/domain/access";
import { owns } from "@/lib/ownership";

const DB_ERROR: ActionResult = {
  ok: false,
  errors: ["데이터베이스가 연결되지 않아 저장할 수 없습니다. DATABASE_URL 환경변수를 확인하세요."],
};

function parse(raw: ProductFormInput) {
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) } as const;
  }
  const errors = validateProduct(parsed.data);
  return errors.length ? ({ errors } as const) : ({ data: parsed.data } as const);
}

/** 1단계 ① 제품등록 → 저장 후 바로 ② 시장성 검증으로 이동 */
export async function createProduct(raw: ProductFormInput): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  const r = parse(raw);
  if (r.errors) return { ok: false, errors: [...r.errors] };

  let id: string;
  try {
    id = (await prisma.product.create({ data: { ...r.data, organizationId: auth.ctx.orgId }, select: { id: true } })).id;
  } catch (e) {
    console.error(e);
    return { ok: false, errors: ["저장 중 오류가 발생했습니다. 잠시 후 다시 시도하세요."] };
  }
  revalidatePath("/products");
  revalidatePath("/market");
  redirect(`/market/${id}`);
}

/** 제품 정보 수정 — 기존 평가·초안은 그대로 두고, 이후 평가·초안 생성부터 반영 */
export async function updateProduct(id: string, raw: ProductFormInput): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  if (!(await owns.product(auth.ctx.orgId, id))) return { ok: false, errors: [NOT_FOUND_MESSAGE] };
  const r = parse(raw);
  if (r.errors) return { ok: false, errors: [...r.errors] };

  try {
    await prisma.product.update({ where: { id }, data: r.data });
  } catch (e) {
    console.error(e);
    return { ok: false, errors: ["저장 중 오류가 발생했습니다. 잠시 후 다시 시도하세요."] };
  }
  revalidatePath("/", "layout");
  redirect("/products");
}
