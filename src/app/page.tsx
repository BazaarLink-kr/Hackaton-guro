import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ActivityCharts, type TopSku } from "@/components/activity-charts";
import { OutreachSummaryTable } from "@/components/outreach-summary-table";
import { RecentAssessments, type SkuItem } from "@/components/sku-score-drawer";
import { Card, InfoTip, LoadingText, PageTitle, fmtDate, pillPrimary, pillSecondary } from "@/components/ui";
import { activitySource, kpiSource, listAssessments, listOutreaches, scoreOf, toOutreachRow } from "@/lib/assessments";
import { computeKpi, type DashboardKpi } from "@/lib/domain/outreach";
import { isDatabaseConfigured } from "@/lib/prisma";

// cacheComponents: 제목·버튼은 프리렌더, DB 조회 영역은 요청 시점에 스트리밍
type Tab = "summary" | "period";

export default function Home({ searchParams }: PageProps<"/">) {
  const tab = searchParams.then((sp): Tab => (sp.tab === "period" ? "period" : "summary"));
  return (
    <>
      <Suspense fallback={<BannerFrame />}>
        <NextStepBanner />
      </Suspense>

      <PageTitle
        title="홈"
        desc="SKU별 수요 스코어와 바이어 제안 현황을 확인하고 신규 제안·바이어 관리로 이어갑니다."
        actions={
          <>
            <Link href="/follow-ups" className={pillSecondary}>
              신규 제안
            </Link>
            <Link href="/assessments/new" className={pillPrimary}>
              + 제품 수요 검증
            </Link>
          </>
        }
      />

      <Suspense fallback={<HomeTabs active="summary" />}>
        <ActiveTabs tab={tab} />
      </Suspense>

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
    <nav aria-label="홈 보기 전환" className="-mt-2 flex gap-6 border-b border-zinc-200 dark:border-zinc-800">
      {TABS.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            scroll={false}
            aria-current={on ? "page" : undefined}
            className={
              "-mb-px border-b-2 pb-2.5 text-sm font-medium transition-colors " +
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

// ───────── 상단 배너: 현재 상태에 맞는 다음 행동 1개 ─────────

function BannerFrame({ children }: { children?: React.ReactNode }) {
  return (
    <div className="bg-plus-grid -mx-5 -mt-8 flex min-h-44 items-center justify-center border-b border-zinc-200 px-5 py-7 md:-mx-8 dark:border-zinc-800">
      {children}
    </div>
  );
}

async function NextStepBanner() {
  await connection();

  let step: { title: string; desc: string; href?: string; cta?: string };
  if (!isDatabaseConfigured) {
    step = {
      title: "데이터베이스를 연결하세요",
      desc: "DATABASE_URL · DIRECT_URL 환경변수를 설정하면 평가 저장과 제안 현황 관리가 활성화됩니다.",
    };
  } else {
    const { scores, outreaches } = await kpiSource();
    const kpi = computeKpi(scores, outreaches);
    if (kpi.assessmentCount === 0) {
      step = {
        title: "첫 제품 수요 검증을 시작하세요",
        desc: "제품 정보·한국 실적·일본 검색 키워드를 입력하면 점수와 한/일 제안서 초안이 생성됩니다.",
        href: "/assessments/new",
        cta: "시작하기",
      };
    } else if (kpi.followUpNeededCount > 0) {
      step = {
        title: `신규 제안이 필요한 제안 ${kpi.followUpNeededCount}건`,
        desc: "회신 상황에 맞춰 바이어 관점의 후속 제안을 작성하세요.",
        href: "/follow-ups",
        cta: "확인하기",
      };
    } else if (outreaches.length === 0) {
      step = {
        title: "첫 제안을 기록하세요",
        desc: "평가 상세에서 바이어를 선택해 제안을 기록하면 회신·신규 제안 여부를 추적할 수 있습니다.",
        href: "/buyers",
        cta: "바이어 보기",
      };
    } else {
      step = {
        title: "새 SKU의 수요를 평가해 보세요",
        desc: "검증된 수치로 평가할수록 바이어 세그먼트별 반응을 비교하기 쉬워집니다.",
        href: "/assessments/new",
        cta: "제품 수요 검증",
      };
    }
  }

  return (
    <BannerFrame>
      <div className="flex w-full max-w-xl flex-wrap items-center justify-between gap-5 rounded-2xl border border-zinc-200 bg-panel px-7 py-6 shadow-sm dark:border-zinc-800">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium">{step.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{step.desc}</p>
        </div>
        {step.href && (
          <Link href={step.href} className={pillPrimary}>
            {step.cta}
          </Link>
        )}
      </div>
    </BannerFrame>
  );
}

// ───────── 본문 ─────────

async function HomeBody({ tab: tabPromise }: { tab: Promise<Tab> }) {
  const tab = await tabPromise;
  await connection();
  if (!isDatabaseConfigured) return <KpiStrip kpi={computeKpi([], [])} totalOutreach={0} />;

  const [src, assessments, outreaches, activity] = await Promise.all([
    kpiSource(),
    listAssessments(),
    listOutreaches(),
    activitySource(),
  ]);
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

  // 제품별 최신 평가만 남겨 점수순 상위 5개
  const seen = new Set<string>();
  const topSkus: TopSku[] = items
    .filter((i) => (seen.has(i.productId) ? false : (seen.add(i.productId), true)))
    .sort((a, b) => b.score.total - a.score.total)
    .slice(0, 5)
    .map((i) => ({ assessmentId: i.id, name: i.name, score: i.score.total, missing: i.score.missing.length }));

  if (tab === "period") return <ActivityCharts {...activity} topSkus={topSkus} />;

  return (
    <>
      <KpiStrip kpi={kpi} totalOutreach={src.outreaches.length} />

      <div id="recent" className="scroll-mt-6">
        <Card title="최근 평가" subtitle="제품명을 클릭하면 스코어 상세가 열립니다" info="최근 50건, 최신순">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-sm text-zinc-500">
              <p>아직 평가가 없습니다.</p>
              <Link href="/assessments/new" className={pillPrimary}>
                첫 제품 수요 검증 시작
              </Link>
            </div>
          ) : (
            <RecentAssessments items={items} />
          )}
        </Card>
      </div>

      <Card
        title="제안 상황 Summary"
        subtitle="누구에게 어떤 제안이 나갔는지, 회신·신규 제안 여부"
        info="1단계는 실제 발송 없이 상태를 수동으로 기록합니다. 표에서 바로 상태를 바꿀 수 있습니다."
        actions={
          <Link href="/buyers" className="text-sm font-medium hover:underline">
            바이어 관리
          </Link>
        }
      >
        <OutreachSummaryTable rows={outreaches.map(toOutreachRow)} />
      </Card>
    </>
  );
}

/** KPI: 하나의 카드 안에서 칸을 나눈 스트립 */
function KpiStrip({ kpi, totalOutreach }: { kpi: DashboardKpi; totalOutreach: number }) {
  const cells = [
    {
      label: "수요 평가",
      sub: "누적 평가 건수",
      info: "재평가를 포함한 전체 평가 수",
      value: kpi.assessmentCount,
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
      foot: `미회신 ${kpi.awaitingCount}건`,
    },
    {
      label: "신규 제안 필요",
      sub: "후속 제안 대상",
      info: "신규 제안 상태가 '신규 제안 필요'인 제안",
      value: kpi.followUpNeededCount,
      foot: kpi.followUpNeededCount > 0 ? "신규 제안 화면에서 작성" : "대상 없음",
      href: kpi.followUpNeededCount > 0 ? "/follow-ups" : undefined,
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
          <p className="flex items-center gap-1.5 text-[15px] font-medium">
            {c.label} <InfoTip text={c.info} />
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">{c.sub}</p>
          <p className="mt-5 text-2xl font-medium">{c.value}</p>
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
