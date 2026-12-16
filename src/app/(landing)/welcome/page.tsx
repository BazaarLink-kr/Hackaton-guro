import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { BUYER_DOCK, BuyerSection } from "@/components/landing/buyer-section";
import { SectionDock } from "@/components/landing/section-dock";
import { SELLER_DOCK, SellerSection } from "@/components/landing/seller-section";
import { getAuthUser } from "@/lib/auth";

export const metadata = {
  title: "BazaarLink — K-뷰티 일본 수출 AGENT",
  description: "제품의 일본 시장성 점검부터 일본어 제안서, 바이어 제안 기록, 견적·발주·입금까지 한곳에서 이어서 관리합니다.",
};

type Audience = "seller" | "buyer";
const audienceOf = (v: string | string[] | undefined): Audience => (v === "buyer" ? "buyer" : "seller");

/**
 * 서비스 안내. 비로그인 방문자는 proxy 가 첫 주소(/)를 이 화면으로 rewrite 한다.
 * ?for=buyer 면 바이어(일본어) 안내 — 바이어에게 이 주소를 그대로 보낼 수 있다.
 */
export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    // 대상(판매자/바이어)이 정해지기 전에는 내용을 그리지 않는다 — 바이어 링크에서 판매자 안내가 먼저 보이지 않게
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/welcome">, "searchParams">) {
  const audience = audienceOf((await searchParams).for);
  return <Shell audience={audience} />;
}

function Shell({ audience }: { audience: Audience }) {
  return (
    <>
      <header className="sticky top-0 z-30 h-16 border-b border-zinc-200 bg-white/85 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/85">
        {/* 탭은 오른쪽 버튼 폭과 관계없이 같은 자리: md 이상은 가운데(양옆 같은 폭), 그 아래는 로고 옆 */}
        <div className="mx-auto flex h-full max-w-6xl items-center gap-2 px-4 md:grid md:grid-cols-[1fr_auto_1fr]">
          <Link href={audience === "buyer" ? "/?for=buyer" : "/"} className="flex shrink-0 items-center gap-2 justify-self-start">
            <Image src="/logo.png" alt="" width={32} height={32} priority className="size-8 rounded-full" />
            <span className="hidden flex-col leading-tight lg:flex">
              <span className="font-semibold tracking-tight">BazaarLink</span>
              <span className="text-[11px] tracking-tight text-zinc-500">K-뷰티 일본 수출 AGENT</span>
            </span>
          </Link>
          <nav aria-label="대상 선택" className="flex rounded-lg bg-zinc-100 p-1 text-sm dark:bg-zinc-900">
            <AudienceTab href="/welcome" active={audience === "seller"}>
              판매자
            </AudienceTab>
            <AudienceTab href="/welcome?for=buyer" active={audience === "buyer"} lang="ja">
              バイヤーの方
            </AudienceTab>
          </nav>
          <div className="ml-auto flex justify-end">
            <Suspense fallback={null}>
              <HeaderActions audience={audience} />
            </Suspense>
          </div>
        </div>
      </header>
      <main className="landing-snap mx-auto max-w-5xl px-4">{audience === "buyer" ? <BuyerSection /> : <SellerSection />}</main>
      {audience === "buyer" ? <SectionDock items={BUYER_DOCK} label="ページ内メニュー" /> : <SectionDock items={SELLER_DOCK} label="화면 이동" />}
      <footer className="border-t border-zinc-200 pt-6 pb-24 text-center text-xs text-zinc-500 dark:border-zinc-800">
        <Link href="/privacy" className="hover:underline">
          개인정보처리방침
        </Link>
        {" · "}
        <Link href="/terms" className="hover:underline">
          이용약관
        </Link>
        {" · "}
        <Link href="/privacy#ja" lang="ja" className="hover:underline">
          個人情報の取り扱い
        </Link>
      </footer>
    </>
  );
}

function AudienceTab({ href, active, lang, children }: { href: string; active: boolean; lang?: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      lang={lang}
      aria-current={active ? "page" : undefined}
      className={`rounded-md px-3 py-1.5 font-medium ${active ? "bg-white shadow-sm dark:bg-zinc-800" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"}`}
    >
      {children}
    </Link>
  );
}

/** 상단 오른쪽 버튼 — 로그인 상태면 홈으로. 판매자: 데모·로그인·회원가입, 바이어: 담당자 등록 */
async function HeaderActions({ audience }: { audience: Audience }) {
  const user = await getAuthUser();
  const ghost = "rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900";
  const primary = "rounded-lg bg-zinc-950 px-3 py-2 text-sm font-semibold whitespace-nowrap text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200";
  if (user)
    return (
      <Link href="/" className={primary}>
        홈으로
      </Link>
    );
  if (audience === "buyer")
    return (
      <Link href="/welcome/register" lang="ja" className={primary}>
        <span className="sm:hidden">ご登録</span>
        <span className="hidden sm:inline">ご担当者を登録する</span>
      </Link>
    );
  return (
    <div className="flex items-center gap-1">
      <Link href="/login" className={`${ghost} hidden md:inline-flex`}>
        데모로 둘러보기
      </Link>
      <Link href="/login" className={ghost}>
        로그인
      </Link>
      <Link href="/signup" className={primary}>
        회원가입
      </Link>
    </div>
  );
}
