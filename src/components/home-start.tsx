import Link from "next/link";
import { ClipboardList, Gauge, Send } from "lucide-react";
import { pillPrimary } from "@/components/ui";

const STEPS = [
  { icon: ClipboardList, title: "제품 정보 넣기", desc: "제품 이름, 성분, 사진을 넣어요. 제품 페이지 주소를 넣으면 자동으로 채워 줘요." },
  { icon: Gauge, title: "일본에서 팔릴지 점수 보기", desc: "한국에서 팔린 숫자와 일본 검색 수를 넣으면 팔릴 가능성 점수가 나와요." },
  { icon: Send, title: "바이어에게 보낼 제안서 받기", desc: "점수와 근거를 담은 일본어 제안서가 자동으로 만들어져요." },
] as const;

/** 홈: 아직 제품이 없는 처음 사용자에게 대시보드 대신 보여 주는 시작 안내 */
export function HomeStart() {
  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-zinc-200 bg-panel p-6 sm:p-8 dark:border-zinc-800">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">3단계로 일본 수출을 준비해요</h2>
        <p className="mt-1 text-sm text-zinc-500">수출이 처음이어도 괜찮아요. 순서대로 따라오면 돼요.</p>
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
          제품 등록하기 →
        </Link>
        <p className="text-xs text-zinc-500">바이어는 BazaarLink가 찾아서 연결해 드려요.</p>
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
