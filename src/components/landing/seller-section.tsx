import Link from "next/link";
import { BarChart3, Handshake, PackageCheck, ReceiptText } from "lucide-react";

const STAGES = [
  {
    step: 1,
    icon: PackageCheck,
    title: "제품",
    items: ["제품등록: 제품 정보·타겟·브랜드 스토리 정리", "시장성 검증: 한국 실적·일본 검색 수요로 점수와 보완 항목 확인", "제안: 한국어·일본어 제안서 초안 자동 작성"],
  },
  {
    step: 2,
    icon: Handshake,
    title: "바이어",
    items: ["채널별 세그먼트로 일본 바이어 관리", "CSV로 바이어 목록 가져오기", "제품에 맞는 바이어 매칭"],
  },
  {
    step: 3,
    icon: ReceiptText,
    title: "수주·회수",
    items: ["견적 조건 기록", "발주·출고·청구·입금 관리", "재발주 시점 확인"],
  },
  {
    step: 4,
    icon: BarChart3,
    title: "성과 검증",
    items: ["제안 → 회신 → 견적 → 발주 흐름 확인", "세그먼트별·수요 근거별 성과 비교"],
  },
];

const FLOW = ["제품 등록", "일본 수요 점검", "일본어 제안서", "바이어 제안·기록", "견적·발주·입금", "성과 확인"];

const PRICING = [
  { title: "가입·기본 이용 무료", desc: "제품 등록부터 제안서 작성, 바이어·수주 관리까지 기본 기능을 무료로 씁니다." },
  { title: "거래 성사 시 거래대금의 3% 성과수수료", desc: "바이어와 거래가 성사된 경우에만, 해당 거래대금 기준으로 청구합니다." },
  { title: "물류·통관·성분분석 등은 실비 청구", desc: "필요한 부대 업무는 실제 든 비용만 청구합니다." },
];

/** 판매자(한국 제조사·브랜드사)용 안내 */
export function SellerSection() {
  return (
    <div className="flex flex-col gap-14 break-keep">
      <section className="flex flex-col gap-5 pt-6 text-center sm:pt-10">
        <p className="text-sm font-medium text-violet-700 dark:text-violet-300">한국 화장품 제조사·브랜드사를 위한</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          K-뷰티 일본 수출을
          <br className="sm:hidden" /> 단계별로 관리하세요
        </h1>
        <p className="mx-auto max-w-xl text-zinc-600 dark:text-zinc-400">
          제품의 일본 시장성 점검부터 일본어 제안서, 바이어 제안 기록, 견적·발주·입금까지 한곳에서 이어서 관리합니다.
        </p>
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/login" className="rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800">
            데모로 둘러보기
          </Link>
          <Link href="/welcome/request" className="rounded-lg bg-zinc-900 px-5 py-3 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200">
            초대 코드 요청
          </Link>
        </div>
        <p className="text-xs text-zinc-500">데모는 로그인 화면의 &lsquo;데모로 둘러보기&rsquo;로 들어가며, 보기 전용입니다.</p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold tracking-tight">제공하는 기능</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {STAGES.map((s) => (
            <div key={s.step} className="rounded-2xl border border-zinc-200 bg-panel p-5 dark:border-zinc-800">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-violet-600 text-xs font-semibold text-white">{s.step}</span>
                <s.icon className="size-4 text-zinc-500" aria-hidden />
                <h3 className="font-semibold">{s.title}</h3>
              </div>
              <ul className="flex flex-col gap-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                {s.items.map((i) => (
                  <li key={i}>・{i}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold tracking-tight">이용 흐름</h2>
        <ol className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {FLOW.map((f, i) => (
            <li key={f} className="flex items-center gap-2 text-sm">
              <span className="rounded-full border border-zinc-300 px-3 py-1.5 dark:border-zinc-700">
                <span className="mr-1.5 text-xs text-zinc-500">{i + 1}</span>
                {f}
              </span>
              {i < FLOW.length - 1 && (
                <span className="hidden text-zinc-400 sm:inline" aria-hidden>
                  →
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold tracking-tight">이용요금</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {PRICING.map((p) => (
            <div key={p.title} className="rounded-2xl border border-zinc-200 bg-panel p-5 dark:border-zinc-800">
              <h3 className="font-semibold">{p.title}</h3>
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">{p.desc}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-zinc-500">요금은 판매자에게만 적용되며, 바이어는 이용료가 없습니다.</p>
      </section>

      <section id="invite" className="flex scroll-mt-20 flex-col gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">초대 코드 요청</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            지금은 초대받은 판매자만 가입할 수 있습니다. 아래 정보를 남겨 주시면 확인 후 이메일로 초대 코드를 보내 드립니다.
          </p>
        </div>
        <Link href="/welcome/request" className="self-start rounded-lg bg-zinc-900 px-5 py-3 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200">
          초대 코드 요청하기 →
        </Link>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          이미 초대 코드가 있으신가요?{" "}
          <Link href="/signup" className="font-medium underline">
            회원가입
          </Link>
          {" · "}
          <Link href="/login" className="font-medium underline">
            로그인
          </Link>
        </p>
      </section>
    </div>
  );
}
