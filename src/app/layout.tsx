import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppShell } from "@/components/app-shell";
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
  title: "BazaarLink — K-뷰티 일본 수출 AGENT (Guro 해커톤 ver.)",
  description: "수요 수치 기반 스코어링과 한/일 제안서 초안 생성, 바이어 제안 현황 관리",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full text-zinc-900 dark:text-zinc-100">
        <AppShell>
          <main className="flex w-full flex-col gap-6 px-5 py-8 md:px-8">{children}</main>
        </AppShell>
      </body>
    </html>
  );
}
