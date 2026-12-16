import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const COMPANY_URL = "https://bazaarlink.co.kr/pages/%ED%9A%8C%EC%82%AC%EC%86%8C%EA%B0%9C";

const LINKS = {
  seller: [
    { href: "/privacy", label: "개인정보처리방침" },
    { href: "/terms", label: "이용약관" },
  ],
  // 바이어 안내는 일본어로만: 개인정보 일본어 안내만 둔다(이용약관은 판매자 회원용·한국어)
  buyer: [{ href: "/privacy#ja", label: "個人情報の取り扱い" }],
};

/** 안내 페이지 하단. 메뉴가 생기기 전까지는 정책 링크와 회사 소개 버튼만. 아래 여백은 고정 하단 메뉴에 가리지 않게 */
export function LandingFooter({ audience }: { audience: "seller" | "buyer" }) {
  const ja = audience === "buyer";
  const link = "hover:text-zinc-950 hover:underline dark:hover:text-white";
  return (
    <footer lang={ja ? "ja" : undefined} className="border-t border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex max-w-6xl flex-col-reverse gap-6 px-4 pt-10 pb-32 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label={ja ? "ポリシー" : "약관·정책"} className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-600 dark:text-zinc-400">
          {LINKS[audience].map((l) => (
            <Link key={l.href} href={l.href} className={link}>
              {l.label}
            </Link>
          ))}
        </nav>
        <a
          href={COMPANY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-zinc-50 sm:self-auto dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
        >
          {ja ? "会社紹介（韓国語）" : "회사 소개"}
          <ArrowUpRight className="size-4" aria-hidden />
          <span className="sr-only">{ja ? "（新しいタブで開きます）" : "(새 탭에서 열림)"}</span>
        </a>
      </div>
    </footer>
  );
}
