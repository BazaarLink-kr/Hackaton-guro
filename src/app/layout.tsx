import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
// 본문 폰트: Pretendard(한·영) + Pretendard JP(일본어). 동적 서브셋 — 화면에 쓰인 글자 범위만 내려받는다. 자체 호스팅(외부 CDN 없음)
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "pretendard-jp/dist/web/variable/pretendardvariable-jp-dynamic-subset.css";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BazaarLink — K-뷰티 일본 수출 AGENT (Guro 해커톤 ver.)",
  description: "수요 수치 기반 스코어링과 한/일 제안서 초안 생성, 바이어 제안 현황 관리",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full text-zinc-900 dark:text-zinc-100">
        {children}
      </body>
    </html>
  );
}
