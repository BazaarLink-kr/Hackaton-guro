import type { ScoreResult } from "@/lib/domain/scoring";
import { scoreGrade } from "@/lib/domain/scoring";
import { scoreCategoryLabel } from "@/lib/domain/plain-labels";

const BAR = { high: "bg-emerald-500", mid: "bg-amber-500", low: "bg-zinc-400" };

/** 팔릴 가능성 점수: 총점·항목별 막대·근거·채우면 점수가 오르는 항목. 서버/클라이언트 양쪽에서 사용 */
export function ScoreCard({ score, compact = false }: { score: ScoreResult; compact?: boolean }) {
  const grade = scoreGrade(score.total);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end gap-3">
        <span className="text-5xl font-bold tabular-nums">{score.total}</span>
        <span className="pb-1.5 text-zinc-500">/ 100</span>
        <span className="pb-1.5 text-sm font-semibold">{grade.label}</span>
      </div>

      <ul className="flex flex-col gap-3">
        {score.breakdown.map((c) => (
          <li key={c.key}>
            <div className="flex justify-between text-sm">
              <span>{scoreCategoryLabel(c.key, c.label)}</span>
              <span className="tabular-nums text-zinc-500">
                {c.score} / {c.max}
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div className={`h-full ${BAR[grade.tone]}`} style={{ width: `${(c.score / c.max) * 100}%` }} />
            </div>
            {!compact && c.reasons.length > 0 && (
              <ul className="mt-1.5 list-disc pl-5 text-xs text-zinc-500">
                {c.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>

      {score.missing.length > 0 && (
        <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          <p className="mb-1 font-semibold">채우면 점수가 올라가요 ({score.missing.length}개)</p>
          <p>{score.missing.join(" · ")}</p>
        </div>
      )}
    </div>
  );
}
