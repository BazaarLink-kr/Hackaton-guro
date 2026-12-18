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

type Props = PageProps<"/buyers/segments">;

export default function SegmentsPage({ searchParams }: Props) {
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
        <Loader searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Loader({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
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
