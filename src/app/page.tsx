import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { OutreachSummaryTable } from "@/components/outreach-summary-table";
import { RecentAssessments, type SkuItem } from "@/components/sku-score-drawer";
import { Card, DbNotice, LoadingText, fmtDate } from "@/components/ui";
import { kpiSource, listAssessments, listOutreaches, scoreOf, toOutreachRow } from "@/lib/assessments";
import { computeKpi, type DashboardKpi } from "@/lib/domain/outreach";
import { isDatabaseConfigured } from "@/lib/prisma";

// cacheComponents: 정적 헤더는 프리렌더, DB 조회 영역은 요청 시점에 스트리밍
export default function Home() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">대시보드</h1>
          <p className="text-sm text-zinc-500">
            SKU별 수요 스코어와 바이어 제안 현황을 한눈에 확인하고, 추가 제안·바이어 관리로 이어갑니다.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/follow-ups"
            className="rounded-lg border border-violet-300 px-4 py-2 text-sm font-medium text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950"
          >
            추가 제안
          </Link>
          <Link
            href="/assessments/new"
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
          >
            + 새 평가
          </Link>
        </div>
      </div>

      <Suspense fallback={<LoadingText />}>
        <DashboardBody />
      </Suspense>
    </>
  );
}

async function DashboardBody() {
  await connection();
  if (!isDatabaseConfigured) {
    return (
      <>
        <DbNotice />
        <KpiStrip kpi={computeKpi([], [])} />
      </>
    );
  }

  const [src, assessments, outreaches] = await Promise.all([kpiSource(), listAssessments(), listOutreaches()]);
  const kpi = computeKpi(src.scores, src.outreaches);

  const items: SkuItem[] = assessments.map((a) => ({
    id: a.id,
    productId: a.product.id,
    name: a.product.name,
    nameJa: a.product.nameJa,
    brand: a.product.brand,
    category: a.product.category,
    score: scoreOf(a),
    createdAt: fmtDate(a.createdAt),
    outreachCount: a._count.outreaches,
  }));

  return (
    <>
      <KpiStrip kpi={kpi} />

      <Card title={`최근 평가 (${items.length})`} actions={<span className="text-xs text-zinc-500">제품명을 클릭하면 스코어 상세가 열립니다</span>}>
        {items.length === 0 ? (
          <EmptyState text="아직 평가가 없습니다." href="/assessments/new" cta="첫 평가 만들기" />
        ) : (
          <RecentAssessments items={items} />
        )}
      </Card>

      <Card
        title="제안 상황 Summary"
        actions={
          <Link href="/buyers" className="text-xs text-zinc-500 hover:underline">
            바이어 관리 →
          </Link>
        }
      >
        <OutreachSummaryTable rows={outreaches.map(toOutreachRow)} />
      </Card>
    </>
  );
}

function KpiStrip({ kpi }: { kpi: DashboardKpi }) {
  const cards = [
    { label: "총 평가", value: kpi.assessmentCount, sub: `평균 ${kpi.avgScore ?? "—"}점` },
    { label: "제안 발송 (기록)", value: kpi.sentCount, sub: "수동 기록 기준" },
    { label: "회신 완료", value: kpi.repliedCount, sub: "회신 수신" },
    { label: "미회신", value: kpi.awaitingCount, sub: "발송 후 회신 전" },
    { label: "추가 제안 필요", value: kpi.followUpNeededCount, sub: "후속 제안 대상", accent: kpi.followUpNeededCount > 0 },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {cards.map((c) => (
        <div
          key={c.label}
          className={`rounded-xl border bg-white p-4 dark:bg-zinc-900 ${
            c.accent ? "border-violet-300 dark:border-violet-700" : "border-zinc-200 dark:border-zinc-800"
          }`}
        >
          <p className="text-xs text-zinc-500">{c.label}</p>
          <p className={`mt-1 text-2xl font-bold tabular-nums ${c.accent ? "text-violet-700 dark:text-violet-300" : ""}`}>
            {c.value}
          </p>
          <p className="text-xs text-zinc-400">{c.sub}</p>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-sm text-zinc-500">
      <p>{text}</p>
      <Link href={href} className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white dark:bg-white dark:text-zinc-900">
        {cta}
      </Link>
    </div>
  );
}
