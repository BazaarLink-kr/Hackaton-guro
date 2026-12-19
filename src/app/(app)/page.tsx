import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ActivityCharts, type TopSku } from "@/components/activity-charts";
import { OutreachSummaryTable } from "@/components/outreach-summary-table";
import { ReorderTable, reorderCycles } from "@/components/reorder-table";
import { StageCards } from "@/components/stage-cards";
import { HomeStart, NextActionBanner } from "@/components/home-start";
import { listOrders, toOrderView } from "@/lib/deals";
import { getSessionContext } from "@/lib/auth";
import { CheckRepliesButton } from "@/components/check-replies-button";
import type { SkuItem } from "@/components/sku-score-drawer";
import { Card, DbNotice, LoadingText, fmtDate } from "@/components/ui";
import { activitySource, kpiSource, kstDate, listAssessments, listOutreaches, scoreOf, stageSource, toOutreachRow } from "@/lib/assessments";
import { derivePayment } from "@/lib/domain/deal";
import { buildStageSummaries, nextAction } from "@/lib/domain/home-stages";
import { computeKpi } from "@/lib/domain/outreach";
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
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();

  const [src, assessments, outreaches, activity, orders, stage] = await Promise.all([
    kpiSource(orgId),
    listAssessments(orgId),
    listOutreaches(orgId),
    activitySource(orgId),
    listOrders(orgId),
    tab === "summary" ? stageSource(orgId) : null,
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

  if (tab === "period" || !stage) return <ActivityCharts {...activity} topSkus={topSkus} recent={items} />;

  // 처음 온 사람(제품 0개): 대시보드 대신 3단계 시작 안내
  if (stage.products.length === 0) return <HomeStart />;

  const stages = buildStageSummaries({
    ...stage,
    kpi,
    payments: orders.map((o) => derivePayment(toOrderView(o), today).status),
    reorderDue: reorderCycles(orders, today).filter((c) => c.cycle.status === "DUE" || c.cycle.status === "UPCOMING").length,
    today,
  });

  const next = nextAction(stages);
  return (
    <>
      {next && <NextActionBanner label={next.label} href={next.href} />}
      <StageCards stages={stages} recent={items} />

      <ReorderReminders orders={orders} today={today} />

      <Card
        id="summary"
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
