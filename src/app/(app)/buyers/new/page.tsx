import { Suspense } from "react";
import { StageSteps } from "@/components/stage-steps";
import { connection } from "next/server";
import { BuyerForm } from "@/components/buyer-form";
import { NoSegmentsNotice } from "@/components/segment-links";
import Link from "next/link";
import { DbNotice, LoadingText, PageTitle, pillSecondary } from "@/components/ui";
import { ensureDefaultSegments, listSegments } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/prisma";

export default function NewBuyerPage() {
  return (
    <>
      <StageSteps stage="buyer" current="list" />
      <PageTitle
        title="기존 거래처 직접 등록"
        desc="이미 거래하거나 연락 중인 일본 바이어를 직접 추가합니다. 여러 곳이면 CSV 일괄 등록을 이용하세요."
        actions={
          <Link href="/buyers/import" className={pillSecondary}>
            CSV 일괄 등록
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
  const { orgId, isDemo } = await getSessionContext();
  await ensureDefaultSegments(orgId, isDemo);
  const segments = await listSegments(orgId);
  if (!segments.length) return <NoSegmentsNotice from="new" />;
  return <BuyerForm id={null} segments={segments} />;
}
