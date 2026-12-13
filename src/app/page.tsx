import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ActivityCharts, type TopSku } from "@/components/activity-charts";
import { OutreachSummaryTable } from "@/components/outreach-summary-table";
import { ReorderTable, reorderCycles } from "@/components/reorder-table";
import { listOrders } from "@/lib/deals";
import { CheckRepliesButton } from "@/components/check-replies-button";
import { RecentAssessmentsPopup, type SkuItem } from "@/components/sku-score-drawer";
import { Card, DbNotice, InfoTip, LoadingText, fmtDate } from "@/components/ui";
import { activitySource, kpiSource, kstDate, listAssessments, listOutreaches, scoreOf, toOutreachRow } from "@/lib/assessments";
import { computeKpi, type DashboardKpi } from "@/lib/domain/outreach";
import { categoryKo } from "@/lib/domain/types";
import { isDatabaseConfigured } from "@/lib/prisma";

type Tab = "summary" | "period";

// cacheComponents: 탭·버튼은 프리렌더, DB 조회 영역은 요청 시점에 스트리밍
export default function Home({ searchParams }: PageProps<"/">) {
  const tab = searchParams.then((sp): Tab => (sp.tab === "period" ? "period" : "summary"));
  return (
    <>
      <h1 className="sr-only">홈</h1>
      <div className="flex items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800">
        <Suspense fallback={<HomeTabs active="summary" />}>
          <ActiveTabs tab={tab} />
        </Suspense>
        <div className="flex items-center gap-2 pb-2">
          <Link
            href="/proposals"
            className="whitespace-nowrap rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            제안하기
          </Link>
          <Link
            href="/products/new"
            className="whitespace-nowrap rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            + 제품등록
          </Link>
        </div>
      </div>

      <Suspense fallback={<LoadingText />}>
        <HomeBody tab={tab} />
      </Suspense>
    </>
  );
}

// ───────── 탭: Summary | 기간별 (URL ?tab=period 로 공유 가능) ─────────

const TABS: { key: Tab; label: string; href: string }[] = [
  { key: "summary", label: "Summary", href: "/" },
  { key: "period", label: "기간별", href: "/?tab=period" },
];

async function ActiveTabs({ tab }: { tab: Promise<Tab> }) {
  return <HomeTabs active={await tab} />;
}

function HomeTabs({ active }: { active: Tab }) {
  return (
    <nav aria-label="홈 보기 전환" className="-mb-px flex gap-5 sm:gap-7">
      {TABS.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            scroll={false}
            aria-current={on ? "page" : undefined}
            className={
              "block whitespace-nowrap border-b-2 pb-3 text-base font-semibold tracking-tight transition-colors sm:text-lg " +
              (on
                ? "border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100"
                : "border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200")
            }
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

// ───────── 본문 ─────────

async function HomeBody({ tab: tabPromise }: { tab: Promise<Tab> }) {
  const tab = await tabPromise;
  await connection();
  if (!isDatabaseConfigured)
    return (
      <>
        <DbNotice />
        <KpiStrip kpi={computeKpi([], [])} totalOutreach={0} />
      </>
    );

  const [src, assessments, outreaches, activity, orders] = await Promise.all([
    kpiSource(),
    listAssessments(),
    listOutreaches(),
    activitySource(),
    listOrders(),
  ]);
  const today = kstDate(new Date());
  const kpi = computeKpi(src.scores, src.outreaches, today);

  const items: SkuItem[] = assessments.map((a) => ({
    id: a.id,
    productId: a.product.id,
    name: a.product.name,
    nameJa: a.product.nameJa,
    brand: a.product.brand,
    category: categoryKo(a.product.category),
    score: scoreOf(a),
    createdAt: fmtDate(a.createdAt),
    outreachCount: a._count.outreaches,
  }));

  // 제품별 최신 평가만 남겨 점수순 상위 5개
  const seen = new Set<string>();
  const topSkus: TopSku[] = items
    .filter((i) => (seen.has(i.productId) ? false : (seen.add(i.productId), true)))
    .sort((a, b) => b.score.total - a.score.total)
    .slice(0, 5)
    .map((i) => ({ assessmentId: i.id, name: i.name, score: i.score.total, missing: i.score.missing.length }));

  if (tab === "period") return <ActivityCharts {...activity} topSkus={topSkus} recent={items} />;

  return (
    <>
      <KpiStrip kpi={kpi} totalOutreach={src.outreaches.length} recent={items} />

      <ReorderReminders orders={orders} today={today} />

      <Card
        title="제안 상황 Summary"
        subtitle="누구에게 어떤 제안이 나갔는지, 회신·신규 제안 여부"
        info="표에서 바로 상태를 바꿀 수 있습니다. [회신 확인]은 Gmail 받은편지함에서 바이어 이메일로 온 회신을 찾아 '회신 수신'으로 기록합니다(매일 1회 자동 확인)."
        actions={
          <div className="flex items-center gap-3">
            <CheckRepliesButton />
            <Link href="/buyers/match" className="whitespace-nowrap text-sm font-medium hover:underline">
              바이어 매칭
            </Link>
          </div>
        }
      >
        <OutreachSummaryTable rows={outreaches.map(toOutreachRow)} today={today} />
      </Card>
    </>
  );
}

/** KPI: 하나의 카드 안에서 칸을 나눈 스트립 */
function KpiStrip({ kpi, totalOutreach, recent }: { kpi: DashboardKpi; totalOutreach: number; recent?: SkuItem[] }) {
  const cells = [
    {
      label: "수요 평가",
      sub: recent ? "숫자를 누르면 최근 평가" : "누적 평가 건수",
      info: "재평가를 포함한 전체 평가 수. 숫자를 누르면 최근 평가 목록이 팝업으로 열립니다.",
      value: recent ? <RecentAssessmentsPopup items={recent}>{kpi.assessmentCount}</RecentAssessmentsPopup> : kpi.assessmentCount,
      foot: `평균 ${kpi.avgScore ?? "—"}점`,
    },
    {
      label: "제안 발송",
      sub: "발송 기록됨",
      info: "제안 기록 중 '발송 기록됨' 상태인 건수 (수동 기록)",
      value: kpi.sentCount,
      foot: `전체 제안 기록 ${totalOutreach}건`,
    },
    {
      label: "회신 완료",
      sub: "회신 수신",
      info: "회신 상태가 '회신 수신'인 제안",
      value: kpi.repliedCount,
      foot: `미회신 ${kpi.awaitingCount}건 · 관심 ${kpi.interestedCount} · 샘플 ${kpi.sampleRequestedCount} · 거절 ${kpi.declinedCount}`,
    },
    {
      label: "신규 제안 필요",
      sub: "후속 제안 대상",
      info: "신규 제안 상태가 '신규 제안 필요'인 제안",
      value: kpi.followUpNeededCount,
      foot:
        (kpi.actionDueCount > 0 ? `오늘까지 액션 예정 ${kpi.actionDueCount}건 · ` : "") +
        (kpi.followUpNeededCount > 0 ? "제안 화면에서 작성" : "대상 없음"),
      href: kpi.followUpNeededCount > 0 ? "/proposals" : undefined,
    },
  ];

  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-zinc-200 bg-panel sm:grid-cols-2 lg:grid-cols-4 dark:border-zinc-800">
      {cells.map((c, i) => (
        <div
          key={c.label}
          className={`p-5 ${i > 0 ? "border-t border-zinc-200 sm:border-t-0 dark:border-zinc-800" : ""} ${
            i % 2 === 1 ? "sm:border-l" : ""
          } ${i >= 2 ? "sm:border-t lg:border-t-0" : ""} ${i > 0 ? "lg:border-l" : ""} border-zinc-200 dark:border-zinc-800`}
        >
          <p className="flex items-center gap-1.5 text-base font-semibold">
            {c.label} <InfoTip text={c.info} />
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">{c.sub}</p>
          <div className="mt-4 text-3xl font-bold">{c.value}</div>
          {c.href ? (
            <Link href={c.href} className="mt-2 inline-block text-xs text-violet-700 hover:underline dark:text-violet-300">
              {c.foot} →
            </Link>
          ) : (
            <p className="mt-2 text-xs text-zinc-500">{c.foot}</p>
          )}
        </div>
      ))}
    </div>
  );
}

/** 재발주 예상일이 지났거나 14일 이내인 바이어×제품 (없으면 표시 안 함) */
function ReorderReminders({ orders, today }: { orders: Awaited<ReturnType<typeof listOrders>>; today: string }) {
  const due = reorderCycles(orders, today).filter((c) => c.cycle.status === "DUE" || c.cycle.status === "UPCOMING");
  if (due.length === 0) return null;
  return (
    <Card
      title={`재발주 리마인드 (${due.length})`}
      subtitle="과거 발주 간격으로 본 예상 재발주일이 지났거나 다가온 바이어"
      actions={
        <Link href="/orders/reorder" className="text-sm font-medium hover:underline">
          재발주 전체
        </Link>
      }
    >
      <ReorderTable cycles={due} />
    </Card>
  );
}
