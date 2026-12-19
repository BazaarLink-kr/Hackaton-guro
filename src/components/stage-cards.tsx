import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { RecentAssessmentsPopup, type SkuItem } from "@/components/sku-score-drawer";
import type { StageSummary } from "@/lib/domain/home-stages";

/** 홈: 수출 4단계 카드 (단계별 핵심 수치 + 지금 할 일) */
export function StageCards({ stages, recent }: { stages: StageSummary[]; recent?: SkuItem[] }) {
  return (
    <ol aria-label="수출 진행 단계" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
      {stages.map((s, i) => (
        <li key={s.step} className="relative flex flex-col rounded-2xl border border-zinc-200 bg-panel p-5 dark:border-zinc-800">
          {i < stages.length - 1 && (
            <ChevronRight
              aria-hidden
              className="absolute top-1/2 -right-[1.1rem] z-10 hidden size-4 -translate-y-1/2 text-zinc-400 xl:block"
            />
          )}
          <Link href={s.href} className="group flex items-center gap-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white dark:bg-violet-500">
              {s.step}
            </span>
            <span className="text-base font-semibold group-hover:underline">{s.label}</span>
          </Link>

          <dl className="mt-4 flex flex-col gap-2.5 text-sm">
            {s.metrics.map((m) => (
              <div key={m.key} className="flex items-center justify-between gap-3">
                <dt className="text-zinc-500">
                  {m.label}
                  {m.hint && <span className="block text-xs text-zinc-400 dark:text-zinc-500">{m.hint}</span>}
                </dt>
                <dd className="text-right tabular-nums">
                  <span className="text-lg font-bold">
                    {m.key === "assessments" && recent?.length ? <RecentAssessmentsPopup items={recent}>{m.value}</RecentAssessmentsPopup> : m.value}
                  </span>
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-auto pt-4">
            <div className="flex flex-col gap-1.5 border-t border-zinc-200 pt-3 text-sm dark:border-zinc-800">
              {s.todos.length > 0 ? (
                s.todos.slice(0, 2).map((t) => (
                  <Link key={t.label} href={t.href} className="flex items-center gap-2 font-medium text-violet-700 hover:underline dark:text-violet-300">
                    <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-violet-600 dark:bg-violet-400" />
                    {t.label} →
                  </Link>
                ))
              ) : (
                <Link href={s.idle.href} className="text-zinc-500 hover:text-zinc-800 hover:underline dark:hover:text-zinc-200">
                  지금은 할 일이 없어요 · {s.idle.label} →
                </Link>
              )}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
