import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { scoreGrade } from "@/lib/domain/scoring";

export function Card({
  title,
  subtitle,
  info,
  children,
  actions,
  className = "",
  id,
}: {
  id?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  /** 제목 옆 (i) 아이콘 툴팁 */
  info?: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-6 rounded-2xl border border-zinc-200 bg-panel p-6 dark:border-zinc-800 ${className}`}>
      {(title || actions) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            {title && (
              <h2 className="flex items-center gap-1.5 text-base font-semibold">
                {title}
                {info && <InfoTip text={info} />}
              </h2>
            )}
            {subtitle && <p className="mt-0.5 text-sm text-zinc-500">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function InfoTip({ text }: { text: string }) {
  return (
    <span title={text} aria-label={text} className="cursor-help text-zinc-400">
      <Info className="size-3.5" strokeWidth={1.75} />
    </span>
  );
}

/** 페이지 제목 (홈 톤: 중간 굵기) */
export function PageTitle({ title, desc, actions }: { title: string; desc?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight">{title}</h1>
        {desc && <p className="mt-1 text-sm text-zinc-500">{desc}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

/** 검은 pill 버튼 스타일 (주요 액션) */
export const pillPrimary =
  "inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200";
export const pillSecondary =
  "inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800";

export function DbNotice() {
  return (
    <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50 p-5 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
      데이터베이스가 아직 연결되지 않았습니다. <code>DATABASE_URL</code> 환경변수를 설정하면 저장·조회 기능을
      사용할 수 있습니다.
    </div>
  );
}

const TONE = {
  high: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  mid: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  low: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

export function ScoreBadge({ score }: { score: number }) {
  const g = scoreGrade(score);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE[g.tone]}`}>
      <b className="tabular-nums">{score}</b>
      {g.label}
    </span>
  );
}

export function LoadingText() {
  return <p className="text-sm text-zinc-500">불러오는 중...</p>;
}

export const fmtDate = (d: Date) =>
  d.toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "short", timeStyle: "short" });
