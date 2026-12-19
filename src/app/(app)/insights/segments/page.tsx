import { Suspense } from "react";
import { DimensionCards, SEGMENT_DIMENSIONS, InsightEmpty, SampleNote, loadInsightRows } from "@/components/insight-parts";
import { StageSteps } from "@/components/stage-steps";
import { LoadingText, PageTitle } from "@/components/ui";

export default function InsightSegmentsPage() {
  return (
    <>
      <StageSteps stage="insights" current="segments" />
      <PageTitle title="바이어 유형별 결과" desc="어떤 바이어 세그먼트(채널 유형·우선순위)가 회신·검토·발주·재발주로 이어졌는지 봅니다. 발송 기록된 제안만 분모로 셉니다." />
      <Suspense fallback={<LoadingText />}>
        <Segments />
      </Suspense>
    </>
  );
}

async function Segments() {
  const rows = await loadInsightRows();
  if (!rows?.length) return <InsightEmpty rows={rows} />;
  return (
    <>
      <SampleNote sent={rows.length} />
      <DimensionCards rows={rows} dimensions={SEGMENT_DIMENSIONS} />
    </>
  );
}
