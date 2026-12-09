import { Suspense } from "react";
import { connection } from "next/server";
import { AssessmentForm } from "@/components/assessment-form";
import { DbNotice, LoadingText } from "@/components/ui";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { getAssessment, toInput } from "@/lib/assessments";
import { toFormState } from "@/lib/form-state";
import type { AssessmentInput } from "@/lib/domain/types";

export default function NewAssessmentPage({ searchParams }: PageProps<"/assessments/new">) {
  return (
    <>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">새 수요 평가</h1>
        <p className="text-sm text-zinc-500">
          수치 입력 → 수요 스코어링 → 한/일 제안서 초안 생성. 검증되지 않은 수치는 입력하지 마세요.
        </p>
      </div>
      <Suspense fallback={<LoadingText />}>
        <FormLoader searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function FormLoader({ searchParams }: Pick<PageProps<"/assessments/new">, "searchParams">) {
  await connection();
  const { productId } = await searchParams;

  let initial: Partial<AssessmentInput> | null = null;
  if (isDatabaseConfigured) {
    if (typeof productId === "string") {
      // 같은 제품의 최신 평가를 프리필 (재평가)
      const latest = await prisma.demandAssessment.findFirst({
        where: { productId },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      });
      const a = latest && (await getAssessment(latest.id));
      if (a) initial = toInput(a);
    } else {
      // 신규: 직전 평가의 발신자 정보만 재사용
      const last = await prisma.demandAssessment.findFirst({
        orderBy: { createdAt: "desc" },
        select: { senderInfo: true },
      });
      if (last) initial = { sender: last.senderInfo as AssessmentInput["sender"] };
    }
  }

  return (
    <>
      {!isDatabaseConfigured && <DbNotice />}
      <AssessmentForm initial={toFormState(initial)} />
    </>
  );
}
