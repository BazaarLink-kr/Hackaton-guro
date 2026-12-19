import Link from "next/link";
import { ClipboardList, Gauge, Send } from "lucide-react";
import { pillPrimary } from "@/components/ui";

const STEPS = [
  { icon: ClipboardList, title: "제품등록", desc: "제품명·성분·사진을 입력합니다. 제품 페이지 URL로 자동 입력도 됩니다." },
  { icon: Gauge, title: "시장성 검증", desc: "한국 판매 실적과 일본 검색량을 넣으면 수요 스코어가 나옵니다." },
  { icon: Send, title: "제안", desc: "점수와 근거를 담은 일본어 제안서 초안이 만들어집니다." },
] as const;

/** 홈: 아직 제품이 없는 처음 사용자에게 대시보드 대신 보여 주는 시작 안내 */
export function HomeStart() {
  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-zinc-200 bg-panel p-6 sm:p-8 dark:border-zinc-800">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">3단계로 일본 수출 준비를 시작합니다</h2>
        <p className="mt-1 text-sm text-zinc-500">여기까지는 무료입니다. 순서대로 진행하면 됩니다.</p>
      </div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex flex-col gap-2 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900">
            <span className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white dark:bg-violet-500">{i + 1}</span>
              <s.icon aria-hidden className="size-5 text-violet-700 dark:text-violet-300" />
            </span>
            <span className="font-semibold">{s.title}</span>
            <span className="text-sm text-zinc-600 dark:text-zinc-400">{s.desc}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-col items-start gap-2">
        <Link href="/products/new" className={`${pillPrimary} px-6 py-3 text-base`}>
          제품등록 시작 →
        </Link>
        <p className="text-xs text-zinc-500">바이어는 BazaarLink가 찾아 소개합니다.</p>
      </div>
    </section>
  );
}

/** 홈 맨 위 "지금 할 일" 한 줄 */
export function NextActionBanner({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-5 py-3 text-sm hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/40 dark:hover:bg-violet-950"
    >
      <span>
        <span className="mr-2 font-semibold text-violet-700 dark:text-violet-300">지금 할 일</span>
        {label}
      </span>
      <span aria-hidden className="font-semibold text-violet-700 dark:text-violet-300">
        →
      </span>
    </Link>
  );
}
