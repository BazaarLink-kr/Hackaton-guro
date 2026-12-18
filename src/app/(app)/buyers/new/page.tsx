import { Suspense } from "react";
import { StageSteps } from "@/components/stage-steps";
import { connection } from "next/server";
import { BuyerForm } from "@/components/buyer-form";
import { NoSegmentsNotice } from "@/components/segment-links";
import Link from "next/link";
import { DbNotice, LoadingText, PageTitle, pillSecondary } from "@/components/ui";
import { listSegments } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/prisma";

export default function NewBuyerPage() {
  return (
    <>
      <StageSteps stage="buyer" current="register" />
      <PageTitle
        title="바이어 등록"
        desc="여러 바이어를 한 번에 등록하려면 CSV 일괄 등록을 이용하세요."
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
  const { orgId } = await getSessionContext();
  const segments = await listSegments(orgId);
  if (!segments.length) return <NoSegmentsNotice from="new" />;
  return <BuyerForm id={null} segments={segments} />;
}
