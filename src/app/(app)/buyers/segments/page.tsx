import { Suspense } from "react";
import { StageSteps } from "@/components/stage-steps";
import Link from "next/link";
import { connection } from "next/server";
import { SegmentEditor } from "@/components/segment-editor";
import { DbNotice, LoadingText, PageTitle, pillPrimary, pillSecondary } from "@/components/ui";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { getSessionContext } from "@/lib/auth";
import { segmentScope } from "@/lib/org-scope";
import { segmentReturnPath } from "@/lib/domain/buyer-flow";
import { ensureDefaultSegments } from "@/lib/assessments";

type Props = PageProps<"/buyers/segments">;

export default function SegmentsPage({ searchParams }: Props) {
  return (
    <>
      <StageSteps stage="buyer" current="list" />
      <PageTitle
        title="세그먼트 관리(고급)"
        desc="처음에는 기본 유형을 그대로 쓰면 됩니다. 바이어가 늘면 우선순위·선호를 조정해 추천 순서와 성과 비교를 다듬으세요. 세그먼트 이름은 바이어에게 보이지 않습니다."
        actions={
          <Link href="/buyers" className={pillSecondary}>
            내 바이어 →
          </Link>
        }
      />
      <Suspense fallback={<LoadingText />}>
        <Loader searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Loader({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId, isDemo } = await getSessionContext();
  await ensureDefaultSegments(orgId, isDemo);
  const back = segmentReturnPath((await searchParams).from);
  const segments = await prisma.buyerSegment.findMany({
    where: segmentScope(orgId),
    orderBy: [{ priority: "asc" }, { channelType: "asc" }, { name: "asc" }],
    include: { _count: { select: { buyers: true } } },
  });
  return (
    <div className="flex flex-col gap-4">
      {back && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-5 py-4 text-sm dark:border-violet-800 dark:bg-violet-950/40">
          {segments.length > 0 ? (
            <>
              <span>세그먼트가 준비됐어요. 이제 바이어를 등록할 수 있습니다.</span>
              <Link href={back.href} className={pillPrimary}>
                {back.label}으로 돌아가기 →
              </Link>
            </>
          ) : (
            <span>세그먼트를 1개 등록하면 {back.label}으로 돌아갈 수 있어요.</span>
          )}
        </div>
      )}
      <SegmentEditor
        startNew={!!back && segments.length === 0}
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
    </div>
  );
}
