import { Suspense } from "react";
import { StageSteps } from "@/components/stage-steps";
import Link from "next/link";
import { connection } from "next/server";
import { BuyerImport } from "@/components/buyer-import";
import { NoSegmentsNotice } from "@/components/segment-links";
import { DbNotice, LoadingText, PageTitle, pillSecondary } from "@/components/ui";
import { listBuyerNames, listSegments } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/prisma";

export default function BuyerImportPage() {
  return (
    <>
      <StageSteps stage="buyer" current="register" />
      <PageTitle
        title="바이어 CSV 일괄 등록"
        desc="템플릿에 맞춘 CSV 파일로 여러 바이어를 한 번에 등록합니다. 등록 전에 행별 검증 결과를 확인할 수 있습니다."
        actions={
          <Link href="/buyers/new" className={pillSecondary}>
            수동 바이어 등록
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
  const [segments, names] = await Promise.all([listSegments(orgId), listBuyerNames(orgId)]);
  if (!segments.length) return <NoSegmentsNotice from="import" />;
  return <BuyerImport segments={segments.map(({ id, name }) => ({ id, name }))} existingNames={names} />;
}
