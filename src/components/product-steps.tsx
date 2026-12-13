import Link from "next/link";

const STEPS = [
  { key: "register", label: "제품등록", href: "/products" },
  { key: "market", label: "시장성 검증", href: "/market" },
  { key: "proposal", label: "제안", href: "/proposals" },
] as const;

/** 1단계 「제품」 안의 진행 순서 표시: ① 제품등록 → ② 시장성 검증 → ③ 제안 */
export function ProductSteps({ current }: { current: (typeof STEPS)[number]["key"] }) {
  return (
    <nav aria-label="1단계 제품 진행 순서" className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="mr-1 font-semibold text-violet-700 dark:text-violet-400">1단계 제품</span>
      {STEPS.map((s, i) => {
        const active = s.key === current;
        return (
          <span key={s.key} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-zinc-400">→</span>}
            <Link
              href={s.href}
              aria-current={active ? "step" : undefined}
              className={`whitespace-nowrap rounded-full px-2.5 py-1 ${
                active
                  ? "bg-violet-600 font-semibold text-white dark:bg-violet-500"
                  : "border border-zinc-300 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              }`}
            >
              {"①②③"[i]} {s.label}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}
