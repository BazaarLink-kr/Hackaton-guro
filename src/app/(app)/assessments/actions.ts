"use server";

import { requireWritable } from "@/lib/auth";
import { NOT_FOUND_MESSAGE } from "@/lib/domain/access";
import { owns } from "@/lib/ownership";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isDatabaseConfigured } from "@/lib/prisma";
import { getAssessment, getProduct, inheritedSender, nextDraftVersion, toInput } from "@/lib/assessments";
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
import { productSheetUrl } from "@/lib/product-sheet";
import type { Prisma } from "@/generated/prisma/client";

export type ActionResult = { ok: true; message?: string } | { ok: false; errors: string[] };

const DB_ERROR: ActionResult = {
  ok: false,
  errors: ["데이터베이스가 연결되지 않아 저장할 수 없습니다. DATABASE_URL 환경변수를 확인하세요."],
};

/** 시장성 검증 화면 입력값 (제품은 등록된 정보, 발신자는 직전 값을 이어받음) */
export type MarketFormInput = Pick<AssessmentFormInput, "korea" | "keywords" | "japan">;

/**
 * 1단계 ② 시장성 검증: 등록된 제품 + 실적·키워드·화제성 → 스코어링 → 평가 v+1과 한/일 초안 생성 → 결과 화면으로.
 * 제품 정보는 바꾸지 않는다(제품등록 화면에서 수정). 발신자는 직전 평가 값을 이어받고, 제안 단계에서 바꾼다.
 */
export async function createAssessment(productId: string, raw: MarketFormInput): Promise<ActionResult> {
  if (!isDatabaseConfigured) return DB_ERROR;

  const auth = await requireWritable();
  if (!auth.ok) return auth;
  const { orgId } = auth.ctx;
  const product = await getProduct(orgId, productId);
  if (!product) return { ok: false, errors: ["제품을 찾을 수 없습니다. 제품등록에서 다시 선택하세요."] };

  const parsed = assessmentSchema.safeParse({
    productId,
    product,
    korea: raw.korea,
    keywords: raw.keywords,
    japan: raw.japan,
    sender: await inheritedSender(orgId, productId),
  });
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
    };
  }
  const input = parsed.data;
  const required = validateRequired(input);
  if (required.length) return { ok: false, errors: required.map((e) => `제품 정보: ${e} (제품등록에서 수정)`) };

  const score = scoreAssessment(input);
  const opts = { sheetUrl: await productSheetUrl(productId) };
  const ko = generateKo(input, opts);
  const ja = generateJa(input, opts);

  let assessmentId: string;
  try {
    assessmentId = await prisma.$transaction(async (tx) => {
      // 같은 제품의 평가 차수 (v1, v2…)
      const prev = await tx.demandAssessment.findFirst({
        where: { productId },
        orderBy: { version: "desc" },
        select: { version: true },
      });

      const a = await tx.demandAssessment.create({
        data: {
          productId,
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
      return a.id;
    });
  } catch (e) {
    console.error(e);
    return { ok: false, errors: ["저장 중 오류가 발생했습니다. 잠시 후 다시 시도하세요."] };
  }

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/market");
  revalidatePath("/proposals");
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
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  if (!(await owns.assessment(auth.ctx.orgId, d.assessmentId))) return { ok: false, errors: [NOT_FOUND_MESSAGE] };
  const version = await nextDraftVersion(d.assessmentId, d.language);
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
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  if (!(await owns.draft(auth.ctx.orgId, draftId))) return { ok: false, errors: [NOT_FOUND_MESSAGE] };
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
  const auth = await requireWritable();
  if (!auth.ok) return auth;
  const a = await getAssessment(auth.ctx.orgId, assessmentId);
  if (!a) return { ok: false, errors: [NOT_FOUND_MESSAGE] };

  const input = toInput(a);
  const opts = { sheetUrl: await productSheetUrl(a.productId) };
  const text = language === "KO" ? generateKo(input, opts) : generateJa(input, opts);
  const version = await nextDraftVersion(assessmentId, language);
  await prisma.proposalDraft.create({
    data: { assessmentId, language, version, status: "DRAFT", ...text },
  });
  revalidatePath(`/assessments/${assessmentId}`);
  return { ok: true, message: `템플릿으로 재생성 (v${version})` };
}
