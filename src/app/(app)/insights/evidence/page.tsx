import { Suspense } from "react";
import { DimensionCards, EVIDENCE_DIMENSIONS, InsightEmpty, SampleNote, loadInsightRows } from "@/components/insight-parts";
import { StageSteps } from "@/components/stage-steps";
import { LoadingText, PageTitle } from "@/components/ui";

export default function InsightEvidencePage() {
  return (
    <>
      <StageSteps stage="insights" current="evidence" />
      <PageTitle title="어떤 근거가 통했나" desc="제안서에 넣은 수요 근거(한국 실적·검색 키워드·뉴스 한 줄)와 제안 시점 점수가 실제 반응·발주로 이어졌는지 봅니다. 발송 기록된 제안만 분모로 셉니다." />
      <Suspense fallback={<LoadingText />}>
        <Evidence />
      </Suspense>
    </>
  );
}

async function Evidence() {
  const rows = await loadInsightRows();
  if (!rows?.length) return <InsightEmpty rows={rows} />;
  return (
    <>
      <SampleNote sent={rows.length} />
      <DimensionCards rows={rows} dimensions={EVIDENCE_DIMENSIONS} />
    </>
  );
}
