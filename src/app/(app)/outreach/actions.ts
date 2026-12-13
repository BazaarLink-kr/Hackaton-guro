"use server";

import { revalidatePath } from "next/cache";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { outreachCreateSchema, outreachUpdateSchema, replyStatusForResponse } from "@/lib/domain/outreach";
import type { ActionResult } from "@/app/(app)/assessments/actions";
import { requireWritable } from "@/lib/auth";
import { NOT_FOUND_MESSAGE } from "@/lib/domain/access";
import { outreachScope } from "@/lib/org-scope";
import { owns } from "@/lib/ownership";

const DB_ERROR: ActionResult = { ok: false, errors: ["데이터베이스가 연결되지 않았습니다."] };

/** 현재 최신 초안 버전을 스냅샷으로 제안 기록 생성 (1단계: 실제 발송 없이 수동 기록) */
export async function createOutreach(raw: unknown): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  const parsed = outreachCreateSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: parsed.error.issues.map((i) => i.message) };
  const d = parsed.data;
  // 평가(제품)와 바이어가 모두 이 회사 것이어야 한다
  const [okA, okB] = await Promise.all([owns.assessment(auth.ctx.orgId, d.assessmentId), owns.buyer(auth.ctx.orgId, d.buyerId)]);
  if (!okA || !okB) return { ok: false, errors: [NOT_FOUND_MESSAGE] };

  const drafts = await prisma.proposalDraft.findMany({
    where: { assessmentId: d.assessmentId },
    orderBy: { version: "desc" },
    select: { language: true, version: true, subject: true },
  });
  const ko = drafts.find((x) => x.language === "KO");
  const ja = drafts.find((x) => x.language === "JA");
  if (!ja && !ko) return { ok: false, errors: ["초안이 없는 평가입니다."] };

  const created = await prisma.outreachLog.create({
    data: {
      assessmentId: d.assessmentId,
      buyerId: d.buyerId,
      koVersion: ko?.version ?? null,
      jaVersion: ja?.version ?? null,
      subject: (ja ?? ko)!.subject,
      sendStatus: d.sendStatus,
      sentAt: d.sendStatus === "SENT" ? new Date() : null,
      notes: d.notes,
    },
  });
  if (d.sendStatus === "SENT") await markDraftSent(created.assessmentId, created.jaVersion);
  revalidatePath("/");
  revalidatePath(`/assessments/${d.assessmentId}`);
  return { ok: true, message: "제안 기록이 추가되었습니다." };
}

/** 홈 Summary에서 발송·회신·신규 제안 상태 변경 */
export async function updateOutreach(raw: unknown): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  const parsed = outreachUpdateSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: ["잘못된 상태 값입니다."] };
  const { id, nextActionDate, ...data } = parsed.data;
  // 반응을 고르면 회신 상태도 맞춤 (회신 상태를 함께 보낸 경우는 그 값 우선)
  if (data.responseType !== undefined && data.replyStatus === undefined) {
    const r = replyStatusForResponse(data.responseType);
    if (r) data.replyStatus = r;
  }

  const current = await prisma.outreachLog.findFirst({
    where: { id, ...outreachScope(auth.ctx.orgId) },
    select: { sentAt: true, assessmentId: true, jaVersion: true },
  });
  if (!current) return { ok: false, errors: [NOT_FOUND_MESSAGE] };

  await prisma.outreachLog.update({
    where: { id },
    data: {
      ...data,
      ...(nextActionDate !== undefined ? { nextActionDate: nextActionDate ? new Date(`${nextActionDate}T00:00:00Z`) : null } : {}),
      // 처음 '발송 기록됨'으로 바뀔 때 발송 시각 기록
      ...(data.sendStatus === "SENT" && !current.sentAt ? { sentAt: new Date() } : {}),
      ...(data.sendStatus === "DRAFT_READY" ? { sentAt: null } : {}),
    },
  });
  if (data.sendStatus === "SENT") await markDraftSent(current.assessmentId, current.jaVersion);
  revalidatePath("/");
  revalidatePath("/proposals");
  revalidatePath(`/assessments/${current.assessmentId}`);
  return { ok: true, message: "상태 저장됨" };
}

/** 발송된 일본어 초안 버전의 상태를 '발송됨'으로 표시 (새 버전을 만들지 않고 해당 버전만 갱신) */
async function markDraftSent(assessmentId: string, jaVersion: number | null) {
  if (jaVersion === null) return;
  await prisma.proposalDraft.updateMany({
    where: { assessmentId, language: "JA", version: jaVersion, status: { not: "SENT" } },
    data: { status: "SENT" },
  });
}
