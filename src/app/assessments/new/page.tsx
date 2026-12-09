import { Suspense } from "react";
import { connection } from "next/server";
import { AssessmentForm, type FormLink } from "@/components/assessment-form";
import { DbNotice, LoadingText } from "@/components/ui";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { getAssessment, getBuyer, getOutreach, toInput } from "@/lib/assessments";
import { toFormState } from "@/lib/form-state";
import type { AssessmentInput } from "@/lib/domain/types";

type Props = PageProps<"/assessments/new">;

export default function NewAssessmentPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<LoadingText />}>
      <FormLoader searchParams={searchParams} />
    </Suspense>
  );
}

const param = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : null);

/**
 * 진입 경로:
 * - (없음)            신규 평가 — 직전 평가의 발신자 정보만 재사용
 * - ?productId=       재평가 — 해당 제품의 최신 평가 프리필
 * - ?buyerId=         바이어 대상 제안 — 저장 시 제안 기록 생성 (productId와 함께 쓸 수 있음)
 * - ?parentId=        신규 제안 — 원 제안의 평가·바이어를 프리필하고 체인으로 연결
 */
async function FormLoader({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  const sp = await searchParams;
  let productId = param(sp.productId);
  let buyerId = param(sp.buyerId);
  const parentId = param(sp.parentId);

  let initial: Partial<AssessmentInput> | null = null;
  let link: FormLink | null = null;
  let baseAssessmentId: string | null = null;

  if (isDatabaseConfigured) {
    if (parentId) {
      const parent = await getOutreach(parentId);
      if (parent) {
        baseAssessmentId = parent.assessmentId;
        productId = parent.assessment.productId;
        buyerId = parent.buyerId;
        link = {
          buyerId: parent.buyerId,
          buyerName: parent.buyer.companyName,
          parentOutreachId: parent.id,
          parentSubject: parent.subject,
        };
      }
    } else if (buyerId) {
      const buyer = await getBuyer(buyerId);
      if (buyer) link = { buyerId: buyer.id, buyerName: buyer.companyName, parentOutreachId: null, parentSubject: null };
    }

    if (!baseAssessmentId && productId) {
      const latest = await prisma.demandAssessment.findFirst({
        where: { productId },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      });
      baseAssessmentId = latest?.id ?? null;
    }

    if (baseAssessmentId) {
      const a = await getAssessment(baseAssessmentId);
      if (a) initial = toInput(a);
    } else {
      const last = await prisma.demandAssessment.findFirst({
        orderBy: { createdAt: "desc" },
        select: { senderInfo: true },
      });
      if (last) initial = { sender: last.senderInfo as AssessmentInput["sender"] };
    }
  }

  const title = link?.parentOutreachId ? "신규 제안 작성" : link ? "바이어 대상 제안 작성" : initial?.productId ? "재평가" : "제품 수요 검증";

  return (
    <>
      <div>
        <h1 className="text-[26px] font-medium tracking-tight">{title}</h1>
        <p className="text-sm text-zinc-500">
          수치 입력 → 수요 스코어링 → 한/일 제안서 초안 생성. 검증되지 않은 수치는 입력하지 마세요.
        </p>
      </div>
      {!isDatabaseConfigured && <DbNotice />}
      <AssessmentForm initial={toFormState(initial)} link={link} />
    </>
  );
}
