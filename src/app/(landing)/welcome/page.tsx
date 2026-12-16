import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { BuyerSection } from "@/components/landing/buyer-section";
import { SellerSection } from "@/components/landing/seller-section";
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
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/85 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/85">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.png" alt="" width={32} height={32} priority className="size-8 rounded-full" />
            <span className="hidden flex-col leading-tight sm:flex">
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
          <Suspense fallback={<span className="w-16" />}>
            <AccountLink audience={audience} />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-16">{audience === "buyer" ? <BuyerSection /> : <SellerSection />}</main>
      <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500 dark:border-zinc-800">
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

/** 로그인 상태면 홈으로, 아니면 판매자 로그인 (바이어 안내에서는 숨김 — 바이어 계정은 준비 중) */
async function AccountLink({ audience }: { audience: Audience }) {
  const user = await getAuthUser();
  const cls = "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900";
  if (user)
    return (
      <Link href="/" className={cls}>
        홈으로
      </Link>
    );
  if (audience === "buyer") return <span className="w-16" />;
  return (
    <Link href="/login" className={cls}>
      로그인
    </Link>
  );
}
