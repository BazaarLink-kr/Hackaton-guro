import type { ReactNode } from "react";
import { scoreGrade } from "@/lib/domain/scoring";

export function Card({ title, children, actions }: { title?: ReactNode; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-4">
          {title && <h2 className="text-base font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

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
