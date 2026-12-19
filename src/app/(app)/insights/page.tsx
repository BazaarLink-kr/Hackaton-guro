import { Suspense } from "react";
import Link from "next/link";
import { InsightEmpty, SampleNote, loadInsightRows } from "@/components/insight-parts";
import { StageSteps } from "@/components/stage-steps";
import { Card, LoadingText, PageTitle } from "@/components/ui";
import { MIN_SAMPLE, aggregateFunnel, rate, type Funnel } from "@/lib/domain/insights";

export default function InsightsPage() {
  return (
    <>
      <StageSteps stage="insights" current="overview" />
      <PageTitle
        title="전체 진행 결과"
        desc="발송한 제안이 회신·관심·견적·발주·재발주로 얼마나 이어졌는지 단계별로 봅니다. 발송 기록된 제안만 분모로 셉니다."
      />
      <Suspense fallback={<LoadingText />}>
        <Overview />
      </Suspense>
    </>
  );
}

const STEPS: { key: keyof Funnel; label: string }[] = [
  { key: "sent", label: "발송" },
  { key: "replied", label: "회신" },
  { key: "positive", label: "관심·샘플" },
  { key: "quoted", label: "견적" },
  { key: "ordered", label: "발주" },
  { key: "reordered", label: "재발주" },
];

async function Overview() {
  const rows = await loadInsightRows();
  if (!rows?.length) return <InsightEmpty rows={rows} />;
  const f = aggregateFunnel(rows, () => "전체")[0];
  const small = f.sent < MIN_SAMPLE;

  return (
    <>
      <SampleNote sent={f.sent} />
      <Card title="제안부터 다시 주문까지" subtitle="막대 = 발송 대비 비율 · 오른쪽 = 직전 단계 대비 전환율">
        <ol className="flex flex-col gap-3">
          {STEPS.map((s, i) => {
            const n = f[s.key] as number;
            const ofSent = rate(n, f.sent) ?? 0;
            const prev = i > 0 ? (f[STEPS[i - 1].key] as number) : null;
            const ofPrev = prev !== null ? rate(n, prev) : null;
            return (
              <li key={s.key} className="grid grid-cols-[5.5rem_minmax(0,1fr)_6.5rem] items-center gap-3 text-sm sm:grid-cols-[8rem_minmax(0,1fr)_9rem]">
                <span className="font-medium">{s.label}</span>
                <div className="h-6 overflow-hidden rounded bg-zinc-100 dark:bg-zinc-800" title={`${s.label}: ${n}건 (발송 대비 ${ofSent}%)`}>
                  <div
                    className={`h-full rounded ${small ? "bg-violet-300 dark:bg-violet-800" : "bg-violet-600 dark:bg-violet-500"}`}
                    style={{ width: `${Math.max(ofSent, n ? 4 : 0)}%` }}
                  />
                </div>
                <span className="text-right text-xs tabular-nums whitespace-nowrap">
                  <b className="text-sm">{n}건</b> <span className="text-zinc-500">{ofSent}%</span>
                  {prev !== null && <span className="block text-zinc-500">직전 대비 {ofPrev !== null ? `${ofPrev}%` : "—"}</span>}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-xs text-zinc-500">
          회신 중 거절 {f.declined}건 · 샘플·자료 요청 {f.sample}건. 재발주 = 같은 바이어×제품 발주가 2건 이상인 제안.
        </p>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <DrillLink href="/insights/segments" title="바이어 유형별 결과 →" desc="채널 유형·우선순위별로 어느 바이어 세그먼트가 반응·발주로 이어졌는지" />
        <DrillLink href="/insights/evidence" title="어떤 근거가 통했나 →" desc="근거 조합·뉴스 한 줄·제안 시점 점수대별로 어떤 근거가 설득력이 있었는지" />
      </div>
    </>
  );
}

function DrillLink({ href, title, desc }: { href: string; title: string; desc: string }) {
  return (
    <Link
      href={href}
      className="rounded-2xl border border-zinc-200 bg-panel p-5 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
    >
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm text-zinc-500">{desc}</p>
    </Link>
  );
}
