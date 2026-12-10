"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isDatabaseConfigured } from "@/lib/prisma";
import { getAssessment, toInput } from "@/lib/assessments";
import {
  DRAFT_STATUSES,
  DRAFT_STATUS_LABEL,
  assessmentSchema,
  validateRequired,
  type AssessmentFormInput,
  type DraftStatus,
} from "@/lib/domain/types";
import { scoreAssessment } from "@/lib/domain/scoring";
import { generateKo } from "@/lib/domain/proposal-ko";
import { generateJa } from "@/lib/domain/proposal-ja";
import type { Prisma } from "@/generated/prisma/client";

export type ActionResult = { ok: true; message?: string } | { ok: false; errors: string[] };

const DB_ERROR: ActionResult = {
  ok: false,
  errors: ["데이터베이스가 연결되지 않아 저장할 수 없습니다. DATABASE_URL 환경변수를 확인하세요."],
};

/** 신규 제안·바이어 대상 제안으로 진입한 경우의 연결 정보 */
export type AssessmentLink = { buyerId?: string | null; parentOutreachId?: string | null };

/**
 * 수치 입력 → 스코어링 → 한/일 초안 생성 → 저장 후 상세 페이지로 이동.
 * link.buyerId가 있으면 해당 바이어 대상 제안 기록(초안 준비)을 함께 만들고,
 * link.parentOutreachId가 있으면 원 제안의 신규 제안 상태를 '완료'로 바꾼다.
 */
export async function createAssessment(raw: AssessmentFormInput, link: AssessmentLink = {}): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;

  const parsed = assessmentSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
    };
  }
  const input = parsed.data;
  const required = validateRequired(input);
  if (required.length) return { ok: false, errors: required };

  const score = scoreAssessment(input);
  const ko = generateKo(input);
  const ja = generateJa(input);

  let assessmentId: string;
  try {
    assessmentId = await prisma.$transaction(async (tx) => {
      // 기존 제품 재평가면 제품 마스터를 최신 입력으로 갱신, 아니면 신규 생성
      const product = input.productId
        ? await tx.product.update({ where: { id: input.productId }, data: input.product })
        : await tx.product.create({ data: input.product });

      // 같은 제품의 평가 차수 (v1, v2…)
      const prev = await tx.demandAssessment.findFirst({
        where: { productId: product.id },
        orderBy: { version: "desc" },
        select: { version: true },
      });

      const a = await tx.demandAssessment.create({
        data: {
          productId: product.id,
          version: (prev?.version ?? 0) + 1,
          ...input.korea,
          ...input.japan,
          senderInfo: input.sender,
          score: score.total,
          scoreBreakdown: score as unknown as Prisma.InputJsonValue,
          keywords: {
            create: input.keywords.map((k) => ({
              ...k,
              checkedAt: k.checkedAt ? new Date(k.checkedAt) : null,
              yahooCheckedAt: k.yahooCheckedAt ? new Date(k.yahooCheckedAt) : null,
            })),
          },
          drafts: {
            create: [
              { language: "KO", version: 1, ...ko },
              { language: "JA", version: 1, ...ja },
            ],
          },
        },
      });

      if (link.buyerId) {
        await tx.outreachLog.create({
          data: {
            assessmentId: a.id,
            buyerId: link.buyerId,
            koVersion: 1,
            jaVersion: 1,
            subject: ja.subject,
            parentId: link.parentOutreachId ?? null,
          },
        });
        if (link.parentOutreachId) {
          await tx.outreachLog.update({
            where: { id: link.parentOutreachId },
            data: { followUpStatus: "DONE" },
          });
        }
      }
      return a.id;
    });
  } catch (e) {
    console.error(e);
    return { ok: false, errors: ["저장 중 오류가 발생했습니다. 잠시 후 다시 시도하세요."] };
  }

  revalidatePath("/");
  revalidatePath("/follow-ups");
  redirect(`/assessments/${assessmentId}`);
}

type DraftInput = {
  assessmentId: string;
  language: "KO" | "JA";
  subject: string;
  body: string;
  status: DraftStatus;
};

/** 수정본을 새 버전으로 저장 (이전 버전은 이력으로 보존) */
export async function saveDraft(d: DraftInput): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  if (!DRAFT_STATUSES.includes(d.status)) return { ok: false, errors: ["잘못된 상태 값입니다."] };
  if (!d.subject.trim() || !d.body.trim()) {
    return { ok: false, errors: ["제목과 본문을 입력하세요."] };
  }
  const version = await nextVersion(d.assessmentId, d.language);
  await prisma.proposalDraft.create({
    data: {
      assessmentId: d.assessmentId,
      language: d.language,
      subject: d.subject.trim(),
      body: d.body,
      status: d.status,
      version,
    },
  });
  revalidatePath(`/assessments/${d.assessmentId}`);
  return { ok: true, message: `v${version} 저장 완료` };
}

/** 내용 변경 없이 특정 버전의 상태만 변경 (작성 중 / 발송 준비 / 발송됨 / 보관) */
export async function setDraftStatus(draftId: string, status: DraftStatus): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  if (!DRAFT_STATUSES.includes(status)) return { ok: false, errors: ["잘못된 상태 값입니다."] };
  const d = await prisma.proposalDraft.update({
    where: { id: draftId },
    data: { status },
    select: { assessmentId: true, version: true },
  });
  revalidatePath(`/assessments/${d.assessmentId}`);
  return { ok: true, message: `v${d.version} 상태: ${DRAFT_STATUS_LABEL[status]}` };
}

/** 저장된 수치로 템플릿을 다시 적용해 새 버전 생성 */
export async function regenerateDraft(assessmentId: string, language: "KO" | "JA"): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;
  const a = await getAssessment(assessmentId);
  if (!a) return { ok: false, errors: ["평가를 찾을 수 없습니다."] };

  const input = toInput(a);
  const text = language === "KO" ? generateKo(input) : generateJa(input);
  const version = await nextVersion(assessmentId, language);
  await prisma.proposalDraft.create({
    data: { assessmentId, language, version, status: "DRAFT", ...text },
  });
  revalidatePath(`/assessments/${assessmentId}`);
  return { ok: true, message: `템플릿으로 재생성 (v${version})` };
}

async function nextVersion(assessmentId: string, language: "KO" | "JA") {
  const latest = await prisma.proposalDraft.findFirst({
    where: { assessmentId, language },
    orderBy: { version: "desc" },
    select: { version: true },
  });
  return (latest?.version ?? 0) + 1;
}
