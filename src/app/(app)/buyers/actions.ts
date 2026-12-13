"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { buyerSchema, segmentSchema, type BuyerFormInput, type SegmentFormInput } from "@/lib/domain/outreach";
import { parseBuyerCsv, toBuyerInput } from "@/lib/domain/buyer-csv";
import type { ActionResult } from "@/app/(app)/assessments/actions";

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

/** 세그먼트 등록(id=null) 또는 수정 — 같은 화면에 머무름 */
export async function saveSegment(id: string | null, raw: SegmentFormInput): Promise<ActionResult> {
  if (!isDatabaseConfigured) return { ok: false, errors: ["데이터베이스가 연결되지 않았습니다."] };
  const parsed = segmentSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: parsed.error.issues.map((i) => i.message) };

  const dup = await prisma.buyerSegment.findFirst({
    where: { name: parsed.data.name, ...(id ? { NOT: { id } } : {}) },
    select: { id: true },
  });
  if (dup) return { ok: false, errors: ["같은 이름의 세그먼트가 이미 있습니다."] };

  if (id) await prisma.buyerSegment.update({ where: { id }, data: parsed.data });
  else await prisma.buyerSegment.create({ data: parsed.data });

  revalidatePath("/buyers", "layout");
  return { ok: true, message: id ? "수정했습니다." : "등록했습니다." };
}

export type ImportMode = "skip" | "overwrite";
export type ImportResult =
  | { ok: true; created: number; updated: number; skipped: number; invalid: number }
  | { ok: false; errors: string[] };

/**
 * CSV 일괄 등록. 클라이언트 미리보기와 같은 파서로 서버에서 다시 검증하고,
 * 오류 행은 제외. 같은 회사명이 이미 있으면 mode에 따라 건너뛰거나 덮어씀.
 */
export async function importBuyers(csvText: string, mode: ImportMode): Promise<ImportResult> {
  if (!isDatabaseConfigured) return { ok: false, errors: ["데이터베이스가 연결되지 않았습니다."] };
  if (csvText.length > 2_000_000) return { ok: false, errors: ["파일이 너무 큽니다. (2MB 이하)"] };

  const [segments, existing] = await Promise.all([
    prisma.buyerSegment.findMany({ select: { id: true, name: true } }),
    prisma.buyer.findMany({ select: { companyName: true } }),
  ]);
  const parsed = parseBuyerCsv(
    csvText,
    segments,
    existing.map((b) => b.companyName),
  );
  if (!parsed.ok) return { ok: false, errors: [parsed.error] };

  const valid = parsed.rows.filter((r) => r.errors.length === 0 && r.segmentId);
  const toCreate = valid.filter((r) => !r.existing);
  const toUpdate = mode === "overwrite" ? valid.filter((r) => r.existing) : [];
  const data = (r: (typeof valid)[number]) => buyerSchema.parse(toBuyerInput(r.values, r.segmentId!));

  // 기존 회사명은 표기(공백·대소문자) 차이가 있을 수 있어 DB 원래 이름으로 매칭
  const norm = (s: string) => s.replace(/\s+/g, "").toLowerCase();
  const dbName = new Map(existing.map((b) => [norm(b.companyName), b.companyName]));

  await prisma.$transaction([
    prisma.buyer.createMany({ data: toCreate.map(data), skipDuplicates: true }),
    ...toUpdate.map((r) => {
      const companyName = dbName.get(norm(r.values.companyName))!;
      // Task 6에서 로그인한 회사 id로 교체 (지금은 기존 데이터 소유자인 데모 회사)
      const where = { organizationId_companyName: { organizationId: "org_demo", companyName } };
      return prisma.buyer.update({ where, data: { ...data(r), companyName } });
    }),
  ]);

  revalidatePath("/buyers");
  return {
    ok: true,
    created: toCreate.length,
    updated: toUpdate.length,
    skipped: valid.length - toCreate.length - toUpdate.length,
    invalid: parsed.rows.length - valid.length,
  };
}
