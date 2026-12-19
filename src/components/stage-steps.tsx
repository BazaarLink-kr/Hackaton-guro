import Link from "next/link";
import { navHint } from "@/lib/domain/hints";

/** 수출 단계별 하위 진행 순서 (사이드바 그룹과 같은 순서) */
const STAGES = {
  product: {
    label: "1단계 제품",
    steps: [
      { key: "register", label: "제품등록", href: "/products" },
      { key: "market", label: "시장성 검증", href: "/market" },
      { key: "proposal", label: "제안", href: "/proposals" },
    ],
  },
  buyer: {
    label: "2단계 바이어",
    steps: [
      { key: "list", label: "내 바이어", href: "/buyers" },
      { key: "match", label: "바이어 매칭", href: "/buyers/match" },
    ],
  },
  deal: {
    label: "3단계 수주·회수",
    steps: [
      { key: "quotes", label: "견적", href: "/orders/quotes" },
      { key: "orders", label: "발주·회수", href: "/orders" },
      { key: "reorder", label: "재발주", href: "/orders/reorder" },
    ],
  },
  insights: {
    label: "4단계 성과 검증",
    steps: [
      { key: "overview", label: "전체 퍼널", href: "/insights" },
      { key: "segments", label: "세그먼트 성과", href: "/insights/segments" },
      { key: "evidence", label: "수요 근거 성과", href: "/insights/evidence" },
    ],
  },
} as const;

type Stage = keyof typeof STAGES;
type StepKey<S extends Stage> = (typeof STAGES)[S]["steps"][number]["key"];

/** 예: 「1단계 제품  ① 제품등록 → ② 시장성 검증 → ③ 제안」 */
export function StageSteps<S extends Stage>({ stage, current }: { stage: S; current: StepKey<S> }) {
  const { label, steps } = STAGES[stage];
  return (
    <nav aria-label={`${label} 진행 순서`} className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="mr-1 font-semibold text-violet-700 dark:text-violet-400">{label}</span>
      {steps.map((s, i) => {
        const active = s.key === current;
        return (
          <span key={s.key} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-zinc-400">→</span>}
            <Link
              href={s.href}
              aria-current={active ? "step" : undefined}
              title={navHint(s.href) || undefined}
              className={`whitespace-nowrap rounded-full px-2.5 py-1 ${
                active
                  ? "bg-violet-600 font-semibold text-white dark:bg-violet-500"
                  : "border border-zinc-300 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              }`}
            >
              {"①②③④⑤"[i]} {s.label}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}
