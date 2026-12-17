"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { productSchema, validateProduct, type ProductFormInput } from "@/lib/domain/types";
import type { ActionResult } from "@/app/(app)/assessments/actions";
import { requireWritable } from "@/lib/auth";
import { NOT_FOUND_MESSAGE } from "@/lib/domain/access";
import { owns } from "@/lib/ownership";
import { newSheetToken, withDerivedKeyIngredients } from "@/lib/domain/catalog";

const DB_ERROR: { ok: false; errors: string[] } = {
  ok: false,
  errors: ["데이터베이스가 연결되지 않아 저장할 수 없습니다. DATABASE_URL 환경변수를 확인하세요."],
};

function parse(raw: ProductFormInput) {
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) } as const;
  }
  // '주요 성분' 칸(키워드 판정·이전 제안서 호환)은 성분 표에서 만든 뒤 필수 검사
  const data = withDerivedKeyIngredients(parsed.data);
  const errors = validateProduct(data);
  return errors.length ? ({ errors } as const) : ({ data } as const);
}

export type CreateProductResult = { ok: true; id: string } | { ok: false; errors: string[] };

/**
 * 1단계 ① 제품등록. 저장 후 이동은 화면이 한다 — 고른 이미지를 먼저 올린 뒤 ② 시장성 검증으로 간다.
 * 제품 시트 토큰도 이때 만든다.
 */
export async function createProduct(raw: ProductFormInput): Promise<CreateProductResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  const r = parse(raw);
  if (r.errors) return { ok: false, errors: [...r.errors] };

  let id: string;
  try {
    id = (
      await prisma.product.create({
        data: { ...r.data, organizationId: auth.ctx.orgId, sheetToken: newSheetToken() },
        select: { id: true },
      })
    ).id;
  } catch (e) {
    console.error(e);
    return { ok: false, errors: ["저장 중 오류가 발생했습니다. 잠시 후 다시 시도하세요."] };
  }
  revalidatePath("/products");
  revalidatePath("/market");
  return { ok: true, id };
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

/** 제품 시트 링크 새로 발급 — 이전 링크는 더 이상 열리지 않는다 */
export async function regenerateSheetToken(id: string): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  if (!(await owns.product(auth.ctx.orgId, id))) return { ok: false, errors: [NOT_FOUND_MESSAGE] };
  await prisma.product.update({ where: { id }, data: { sheetToken: newSheetToken() } });
  revalidatePath(`/products/${id}/edit`);
  return { ok: true, message: "새 링크를 발급했습니다. 이전 링크는 더 이상 열리지 않습니다." };
}
