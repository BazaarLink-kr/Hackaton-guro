"use server";

import { requireWritable } from "@/lib/auth";
import { NOT_FOUND_MESSAGE } from "@/lib/domain/access";
import { owns } from "@/lib/ownership";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { getAssessment, nextDraftVersion, toInput } from "@/lib/assessments";
import { senderSchema, type SenderInfo } from "@/lib/domain/types";
import { generateKo } from "@/lib/domain/proposal-ko";
import { generateJa } from "@/lib/domain/proposal-ja";
import { productSheetUrl } from "@/lib/product-sheet";
import type { ActionResult } from "@/app/(app)/assessments/actions";

export type ProposalFormInput = {
  assessmentId: string;
  sender: Record<keyof SenderInfo, string>;
  buyerId: string | null;
  parentOutreachId: string | null;
};

/**
 * 1단계 ③ 제안: 검증된 평가 + 발신자 → 한/일 초안 새 버전 생성.
 * 바이어를 고르면 그 버전으로 제안 기록(초안 준비)을 만들고, 신규 제안이면 원 제안을 '완료'로 바꾼다.
 * 평가 차수는 늘리지 않는다(발신자는 점수와 무관).
 */
export async function createProposal(raw: ProposalFormInput): Promise<ActionResult> {
  if (!isDatabaseConfigured) return { ok: false, errors: ["데이터베이스가 연결되지 않았습니다."] };

  const auth = await requireWritable();
  if (!auth.ok) return auth;
  const { orgId } = auth.ctx;
  const sender = senderSchema.safeParse(raw.sender);
  if (!sender.success) return { ok: false, errors: sender.error.issues.map((i) => `발신자 ${i.path.join(".")}: ${i.message}`) };
  const a = await getAssessment(orgId, raw.assessmentId);
  if (!a) return { ok: false, errors: ["시장성 검증 결과를 찾을 수 없습니다. 제품을 다시 선택하세요."] };
  // 연결 대상(바이어, 원 제안)도 모두 이 회사 것이어야 한다
  if (raw.buyerId && !(await owns.buyer(orgId, raw.buyerId))) return { ok: false, errors: [NOT_FOUND_MESSAGE] };
  if (raw.parentOutreachId && !(await owns.outreach(orgId, raw.parentOutreachId))) return { ok: false, errors: [NOT_FOUND_MESSAGE] };

  const input = { ...toInput(a), sender: sender.data };
  const opts = { sheetUrl: await productSheetUrl(a.productId) };
  const ko = generateKo(input, opts);
  const ja = generateJa(input, opts);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.demandAssessment.update({ where: { id: a.id }, data: { senderInfo: sender.data } });
      const [koVersion, jaVersion] = await Promise.all([nextDraftVersion(a.id, "KO", tx), nextDraftVersion(a.id, "JA", tx)]);
      await tx.proposalDraft.createMany({
        data: [
          { assessmentId: a.id, language: "KO", version: koVersion, ...ko },
          { assessmentId: a.id, language: "JA", version: jaVersion, ...ja },
        ],
      });
      if (raw.buyerId) {
        await tx.outreachLog.create({
          data: { assessmentId: a.id, buyerId: raw.buyerId, koVersion, jaVersion, subject: ja.subject, parentId: raw.parentOutreachId },
        });
        if (raw.parentOutreachId) {
          await tx.outreachLog.update({ where: { id: raw.parentOutreachId }, data: { followUpStatus: "DONE" } });
        }
      }
    });
  } catch (e) {
    console.error(e);
    return { ok: false, errors: ["저장 중 오류가 발생했습니다. 잠시 후 다시 시도하세요."] };
  }

  revalidatePath("/");
  revalidatePath("/proposals");
  revalidatePath("/products");
  redirect(`/assessments/${a.id}`);
}
