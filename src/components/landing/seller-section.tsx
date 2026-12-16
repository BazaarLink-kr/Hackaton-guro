import Link from "next/link";
import { BarChart3, Handshake, PackageCheck, ReceiptText } from "lucide-react";
import { Screen, btnPrimary, btnSecondary, cardCls } from "@/components/landing/screen";
import type { DockItem } from "@/components/landing/section-dock";

export const SELLER_DOCK: DockItem[] = [
  { id: "intro", label: "소개" },
  { id: "features", label: "기능" },
  { id: "flow", label: "흐름" },
  { id: "pricing", label: "요금" },
  { id: "start", label: "시작하기" },
];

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

function StartButtons() {
  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
      <Link href="/login" className={btnSecondary}>
        데모로 둘러보기
      </Link>
      <Link href="/signup" className={btnPrimary}>
        회원가입
      </Link>
    </div>
  );
}

/** 판매자(한국 제조사·브랜드사)용 안내 — 한 화면에 한 주제 */
export function SellerSection() {
  return (
    <div className="break-keep">
      <Screen
        id="intro"
        hero
        center
        eyebrow="한국 화장품 제조사·브랜드사를 위한"
        title={
          <>
            K-뷰티 일본 수출을
            <br /> 단계별로 관리하세요
          </>
        }
        desc="제품의 일본 시장성 점검부터 일본어 제안서, 바이어 제안 기록, 견적·발주·입금까지 한곳에서 이어서 관리합니다."
      >
        <StartButtons />
        <p className="text-xs text-zinc-500">데모는 로그인 화면의 &lsquo;데모로 둘러보기&rsquo;로 들어가며, 보기 전용입니다.</p>
      </Screen>

      <Screen id="features" eyebrow="02 기능" title="수출 단계마다 필요한 일을 한곳에서" desc="제품 준비부터 성과 확인까지, 단계별 메뉴로 이어집니다.">
        <div className="grid gap-4 sm:grid-cols-2">
          {STAGES.map((s) => (
            <div key={s.step} className={cardCls}>
              <div className="mb-4 flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-full bg-violet-600 text-sm font-semibold text-white">{s.step}</span>
                <s.icon className="size-5 text-zinc-500" aria-hidden />
                <h3 className="text-lg font-semibold">{s.title}</h3>
              </div>
              <ul className="flex flex-col gap-2 text-[15px] text-zinc-600 dark:text-zinc-400">
                {s.items.map((i) => (
                  <li key={i}>・{i}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Screen>

      <Screen id="flow" eyebrow="03 흐름" title="등록에서 성과 확인까지 6단계" desc="앞 단계에서 입력한 내용이 다음 단계로 이어집니다.">
        <ol className="grid gap-3 sm:grid-cols-3">
          {FLOW.map((f, i) => (
            <li key={f} className={`${cardCls} flex items-center gap-4`}>
              <span className="text-2xl font-bold text-violet-600 tabular-nums dark:text-violet-400">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-semibold">{f}</span>
            </li>
          ))}
        </ol>
      </Screen>

      <Screen id="pricing" eyebrow="04 요금" title="기본 이용은 무료입니다" desc="요금은 판매자에게만 적용되며, 바이어는 이용료가 없습니다.">
        <div className="grid gap-4 sm:grid-cols-3">
          {PRICING.map((p) => (
            <div key={p.title} className={cardCls}>
              <h3 className="text-lg font-semibold">{p.title}</h3>
              <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">{p.desc}</p>
            </div>
          ))}
        </div>
      </Screen>

      <Screen
        id="start"
        center
        eyebrow="05 시작하기"
        title="데모로 먼저 둘러보세요"
        desc="데모는 보기 전용으로 모든 메뉴를 살펴볼 수 있습니다. 지금은 초대받은 판매자만 가입할 수 있습니다."
      >
        <StartButtons />
        <div className="flex flex-col items-center gap-2 text-sm">
          <Link href="/welcome/request" className="font-medium text-violet-700 hover:underline dark:text-violet-400">
            초대 코드가 없나요? 초대 코드 요청 →
          </Link>
          <p className="text-zinc-600 dark:text-zinc-400">
            이미 계정이 있나요?{" "}
            <Link href="/login" className="font-medium underline">
              로그인
            </Link>
          </p>
        </div>
      </Screen>
    </div>
  );
}
