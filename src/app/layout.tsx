import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "해외영업 Agent — K-뷰티 일본 바이어 제안",
  description: "수요 수치 기반 스코어링과 한/일 제안서 초안 생성",
};

const NAV = [
  { href: "/", label: "대시보드" },
  { href: "/assessments/new", label: "새 평가" },
  { href: "/follow-ups", label: "추가 제안" },
  { href: "/buyers", label: "바이어 관리" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
        <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <nav className="mx-auto flex w-full max-w-6xl items-center gap-6 px-6 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              BazaarLink
              <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-white dark:bg-white dark:text-zinc-900">
                K-Beauty JP Sales MVP
              </span>
            </Link>
            <div className="ml-auto flex gap-5 text-sm text-zinc-600 dark:text-zinc-400">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="hover:text-zinc-950 dark:hover:text-white">
                  {n.label}
                </Link>
              ))}
            </div>
          </nav>
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
