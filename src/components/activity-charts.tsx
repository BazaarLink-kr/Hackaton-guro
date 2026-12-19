"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Table2, ChartColumn } from "lucide-react";
import { InfoTip } from "@/components/ui";
import { RecentAssessmentsPopup, type SkuItem } from "@/components/sku-score-drawer";

const PERIODS = [
  { key: "7D", days: 7, label: "최근 7일" },
  { key: "30D", days: 30, label: "최근 30일" },
  { key: "90D", days: 90, label: "최근 90일" },
] as const;
type PeriodKey = (typeof PERIODS)[number]["key"];

export type TopSku = { assessmentId: string; name: string; score: number; missing: number };

type Point = { date: string; value: number };

/** "2026-12-09" 기준으로 n일 전부터 오늘까지의 날짜 목록 (UTC 연산으로 시간대 영향 없음) */
function dayRange(today: string, days: number): string[] {
  const end = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: days }, (_, i) => new Date(end - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

function bin(dates: string[], range: string[]): Point[] {
  const counts = new Map<string, number>();
  for (const d of dates) counts.set(d, (counts.get(d) ?? 0) + 1);
  return range.map((date) => ({ date, value: counts.get(date) ?? 0 }));
}

const shortDate = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일`;

/**
 * 홈 기간별 탭: 기간 선택(7D/30D/90D) + 일별 평가 차트 + 상위 SKU + 일별 제안 기록 차트.
 * 날짜는 서버에서 KST 기준 YYYY-MM-DD로 변환해 전달받는다.
 */
export function ActivityCharts({
  today,
  assessmentDates,
  outreachDates,
  topSkus,
  recent,
}: {
  today: string;
  assessmentDates: string[];
  outreachDates: string[];
  topSkus: TopSku[];
  recent: SkuItem[];
}) {
  const [period, setPeriod] = useState<PeriodKey>("30D");
  const p = PERIODS.find((x) => x.key === period)!;
  const range = useMemo(() => dayRange(today, p.days), [today, p.days]);
  const assessments = useMemo(() => bin(assessmentDates, range), [assessmentDates, range]);
  const outreaches = useMemo(() => bin(outreachDates, range), [outreachDates, range]);
  const total = (pts: Point[]) => pts.reduce((s, x) => s + x.value, 0);

  return (
    <section className="flex flex-col gap-4">
      {/* 필터는 차트 위 한 줄 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">{p.label}</h2>
        <div role="radiogroup" aria-label="기간" className="flex rounded-full bg-zinc-100 p-1 text-sm dark:bg-zinc-800">
          {PERIODS.map((x) => (
            <button
              key={x.key}
              type="button"
              role="radio"
              aria-checked={period === x.key}
              onClick={() => setPeriod(x.key)}
              className={`rounded-full px-3 py-1 tabular-nums ${
                period === x.key
                  ? "bg-white font-medium text-zinc-950 shadow-sm dark:bg-zinc-950 dark:text-white"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {x.key}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <ChartCard
          title="수요 평가"
          subtitle="일별 평가 건수 (재평가 포함)"
          info="해당 기간에 저장된 수요 평가 수. 날짜는 한국 시간 기준입니다."
          figure={`${total(assessments)}건`}
          hero
          points={assessments}
          unit="건"
          height={260}
        />

        <div className="flex flex-col gap-4">
          <section className="rounded-2xl border border-zinc-200 bg-panel p-6 dark:border-zinc-800">
            <h3 className="flex items-center gap-1.5 text-base font-semibold">
              점수 높은 제품 <InfoTip text="가장 최근 확인한 팔릴 가능성 점수가 높은 제품" />
            </h3>
            <p className="mt-0.5 text-sm text-zinc-500">팔릴 가능성 점수 기준</p>
            {topSkus.length === 0 ? (
              <p className="mt-5 text-sm text-zinc-500">아직 확인한 제품이 없어요.</p>
            ) : (
              <ol className="mt-4 flex flex-col gap-3">
                {topSkus.map((s) => (
                  <li key={s.assessmentId}>
                    <Link href={`/assessments/${s.assessmentId}`} className="group flex flex-col gap-1.5">
                      <span className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate group-hover:underline">{s.name}</span>
                        <span className="shrink-0 font-semibold tabular-nums">{s.score}</span>
                      </span>
                      {/* 얇은 막대: 100점 대비 비율 */}
                      <span className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <span
                          className="block h-full rounded-full"
                          style={{ width: `${s.score}%`, background: "var(--chart-series)" }}
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
            <RecentAssessmentsPopup items={recent} triggerClassName="mt-5 inline-block text-sm font-medium hover:underline">
              전체 보기
            </RecentAssessmentsPopup>
          </section>

          <ChartCard
            title="제안 기록"
            subtitle="일별 바이어 제안 기록 건수"
            info="해당 기간에 생성된 제안 기록 수 (초안 준비 포함, 1단계 수동 기록)."
            figure={`${total(outreaches)}건`}
            points={outreaches}
            unit="건"
            height={120}
            compactAxis
          />
        </div>
      </div>
    </section>
  );
}

function ChartCard({
  title,
  subtitle,
  info,
  figure,
  hero = false,
  points,
  unit,
  height,
  compactAxis = false,
}: {
  title: string;
  subtitle: string;
  info: string;
  figure: string;
  hero?: boolean;
  points: Point[];
  unit: string;
  height: number;
  compactAxis?: boolean;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className="flex flex-col rounded-2xl border border-zinc-200 bg-panel p-6 dark:border-zinc-800">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-1.5 text-base font-semibold">
            {title} <InfoTip text={info} />
          </h3>
          <p className="mt-0.5 text-sm text-zinc-500">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setAsTable((t) => !t)}
          aria-label={asTable ? "차트로 보기" : "표로 보기"}
          title={asTable ? "차트로 보기" : "표로 보기"}
          className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          {asTable ? <ChartColumn className="size-4" strokeWidth={1.75} /> : <Table2 className="size-4" strokeWidth={1.75} />}
        </button>
      </div>
      <p className={`mt-5 font-bold tracking-tight ${hero ? "text-5xl" : "text-3xl"}`}>{figure}</p>
      <div className="mt-auto pt-8">
        {asTable ? (
          <DataTable points={points} unit={unit} label={title} />
        ) : (
          <BarChart points={points} unit={unit} label={title} height={height} compactAxis={compactAxis} />
        )}
      </div>
    </section>
  );
}

function niceMax(v: number) {
  if (v <= 4) return 4;
  const step = Math.pow(10, Math.floor(Math.log10(v)));
  return Math.ceil(v / step) * step;
}

/** 단일 시리즈 막대: ≤24px, 데이터 끝 4px 라운드·기준선 쪽 직각, 막대 사이 2px 간격, 1px 실선 그리드 */
function BarChart({
  points,
  unit,
  label,
  height,
  compactAxis,
}: {
  points: Point[];
  unit: string;
  label: string;
  height: number;
  compactAxis: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...points.map((p) => p.value)));
  const ticks = compactAxis ? [0, max] : [0, max / 4, max / 2, (max * 3) / 4, max];
  const xLabels = compactAxis
    ? [0, points.length - 1]
    : [0, Math.round((points.length - 1) / 4), Math.round((points.length - 1) / 2), Math.round(((points.length - 1) * 3) / 4), points.length - 1];

  return (
    <figure aria-label={`${label} 일별 막대 차트`} className="flex flex-col gap-2">
      <div className="flex gap-3">
        {/* y축 눈금 */}
        <div className="relative w-6 shrink-0 text-right text-[11px] tabular-nums text-zinc-400" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(t / max) * 100}%` }}>
              {Number.isInteger(t) ? t : ""}
            </span>
          ))}
        </div>

        <div className="relative flex-1" style={{ height }} onMouseLeave={() => setHover(null)}>
          {/* 그리드: 1px 실선, 표면에서 한 단계 떨어진 회색 */}
          {ticks.map((t) => (
            <div
              key={t}
              className="pointer-events-none absolute inset-x-0 h-px"
              style={{ bottom: `${(t / max) * 100}%`, background: "var(--chart-grid)" }}
            />
          ))}

          {/* 막대 (2px 간격) — 칼럼 전체가 호버/포커스 영역 */}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {points.map((p, i) => (
              <button
                key={p.date}
                type="button"
                aria-label={`${shortDate(p.date)} ${label} ${p.value}${unit}`}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="flex h-full flex-1 cursor-default items-end justify-center outline-none focus-visible:bg-zinc-100 dark:focus-visible:bg-zinc-800"
              >
                {p.value > 0 && (
                  <span
                    className="block w-full max-w-6 rounded-t-[4px]"
                    style={{
                      height: `${(p.value / max) * 100}%`,
                      background: "var(--chart-series)",
                      opacity: hover === null || hover === i ? 1 : 0.45,
                    }}
                  />
                )}
              </button>
            ))}
          </div>

          {hover !== null && (
            <div
              role="status"
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs shadow-md dark:border-zinc-700 dark:bg-zinc-900"
              style={{ left: `${((hover + 0.5) / points.length) * 100}%` }}
            >
              <p className="text-zinc-500">{shortDate(points[hover].date)}</p>
              <p className="flex items-center gap-1.5 font-medium">
                <span className="size-2 rounded-sm" style={{ background: "var(--chart-series)" }} />
                {points[hover].value}
                {unit}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* x축 */}
      <div className="relative ml-9 h-4 text-[11px] text-zinc-500">
        {xLabels.map((i, k) => (
          <span
            key={`${i}-${k}`}
            className={`absolute whitespace-nowrap ${k === 0 ? "" : k === xLabels.length - 1 ? "-translate-x-full" : "-translate-x-1/2"}`}
            style={{ left: k === 0 ? 0 : k === xLabels.length - 1 ? "100%" : `${((i + 0.5) / points.length) * 100}%` }}
          >
            {shortDate(points[i].date)}
          </span>
        ))}
      </div>
    </figure>
  );
}

function DataTable({ points, unit, label }: { points: Point[]; unit: string; label: string }) {
  const rows = [...points].reverse();
  return (
    <div className="max-h-64 overflow-y-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{label} 일별 데이터</caption>
        <thead className="sticky top-0 bg-panel text-left text-xs font-semibold text-zinc-600 dark:text-zinc-300">
          <tr>
            <th className="py-1.5">날짜</th>
            <th className="py-1.5 text-right">{label}</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((p) => (
            <tr key={p.date} className="border-t border-zinc-100 dark:border-zinc-800">
              <td className="py-1.5 text-zinc-600 dark:text-zinc-400">{p.date}</td>
              <td className="py-1.5 text-right">
                {p.value}
                {unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
