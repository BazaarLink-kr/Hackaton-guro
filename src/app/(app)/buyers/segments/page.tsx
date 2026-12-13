import { Suspense } from "react";
import { StageSteps } from "@/components/stage-steps";
import Link from "next/link";
import { connection } from "next/server";
import { SegmentEditor } from "@/components/segment-editor";
import { DbNotice, LoadingText, PageTitle, pillSecondary } from "@/components/ui";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { getSessionContext } from "@/lib/auth";
import { segmentScope } from "@/lib/org-scope";

export default function SegmentsPage() {
  return (
    <>
      <StageSteps stage="buyer" current="segments" />
      <PageTitle
        title="세그먼트"
        desc="세그먼트는 이후 '어떤 세그먼트에 어떤 수요 근거가 통했는지'를 검증하는 기준입니다. 타겟 적합도 메모는 추천 바이어 매칭에도 쓰입니다."
        actions={
          <Link href="/buyers" className={pillSecondary}>
            바이어 등록 →
          </Link>
        }
      />
      <Suspense fallback={<LoadingText />}>
        <Loader />
      </Suspense>
    </>
  );
}

async function Loader() {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
  const segments = await prisma.buyerSegment.findMany({
    where: segmentScope(orgId),
    orderBy: [{ priority: "asc" }, { channelType: "asc" }, { name: "asc" }],
    include: { _count: { select: { buyers: true } } },
  });
  return (
    <SegmentEditor
      segments={segments.map((s) => ({
        id: s.id,
        name: s.name,
        channelType: s.channelType,
        priority: s.priority,
        categoryPreference: s.categoryPreference,
        description: s.description,
        targetFitNote: s.targetFitNote,
        buyerCount: s._count.buyers,
      }))}
    />
  );
}
