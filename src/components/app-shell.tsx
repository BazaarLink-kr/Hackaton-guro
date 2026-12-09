"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, MessageSquarePlus, PanelLeft, SquarePen, Users, Zap, type LucideIcon } from "lucide-react";

type NavItem = { href: string; label: string; icon: LucideIcon; match: (p: string) => boolean };

const NAV: NavItem[] = [
  { href: "/", label: "홈", icon: House, match: (p) => p === "/" || /^\/assessments\/(?!new)/.test(p) },
  { href: "/assessments/new", label: "제품 수요 검증", icon: SquarePen, match: (p) => p === "/assessments/new" },
  { href: "/follow-ups", label: "신규 제안", icon: MessageSquarePlus, match: (p) => p.startsWith("/follow-ups") },
  { href: "/buyers", label: "바이어 관리", icon: Users, match: (p) => p.startsWith("/buyers") },
];

function pageTitle(p: string) {
  if (p === "/") return "홈";
  if (p === "/assessments/new") return "제품 수요 검증";
  if (p.startsWith("/assessments/")) return "평가 상세";
  if (p.startsWith("/follow-ups")) return "신규 제안";
  if (p === "/buyers/new") return "바이어 등록";
  if (p === "/buyers/import") return "CSV 일괄 등록";
  if (p.startsWith("/buyers/")) return "바이어 수정";
  if (p.startsWith("/buyers")) return "바이어 관리";
  return "";
}

/** 좌측 사이드바 + 흰색 메인 패널(상단 바 포함) 레이아웃 */
export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false); // 데스크톱: 사이드바 접기
  const [mobileOpen, setMobileOpen] = useState(false); // 모바일: 드로어

  const sidebar = (
    <nav className="flex h-full flex-col gap-6 px-4 py-5">
      <Link href="/" className="flex items-center gap-2.5 px-2" onClick={() => setMobileOpen(false)}>
        <span className="grid size-8 place-items-center rounded-full bg-violet-600 text-white">
          <Zap className="size-4 fill-current" />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="font-semibold tracking-tight">BazaarLink</span>
          <span className="text-[11px] text-zinc-500">K-Beauty JP Sales MVP</span>
        </span>
      </Link>
      <Suspense fallback={<NavLinks pathname="" onNavigate={() => setMobileOpen(false)} />}>
        <CurrentNavLinks onNavigate={() => setMobileOpen(false)} />
      </Suspense>
    </nav>
  );

  return (
    <div className="flex min-h-dvh">
      {/* 데스크톱 사이드바 */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-200 md:block ${collapsed ? "w-0 overflow-hidden" : "w-60"}`}
      >
        <div className="sticky top-0 h-dvh w-60">{sidebar}</div>
      </aside>

      {/* 모바일 드로어 */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="메뉴 닫기"
            className="absolute inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative h-full w-64 bg-background shadow-xl">{sidebar}</aside>
        </div>
      )}

      {/* 메인 패널 */}
      <div className="min-w-0 flex-1 p-2 md:pl-0">
        <div className="flex min-h-[calc(100dvh-1rem)] flex-col overflow-hidden rounded-xl border border-zinc-200 bg-panel shadow-sm dark:border-zinc-800">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b border-zinc-200 px-4 dark:border-zinc-800">
            <button
              type="button"
              aria-label="사이드바 토글"
              onClick={() =>
                window.matchMedia("(min-width: 768px)").matches ? setCollapsed((c) => !c) : setMobileOpen(true)
              }
              className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              <PanelLeft className="size-4" strokeWidth={1.75} />
            </button>
            <span className="h-5 w-px bg-zinc-200 dark:bg-zinc-800" />
            <Suspense fallback={null}>
              <CurrentTitle />
            </Suspense>
          </header>
          <div className="flex-1">{children}</div>
        </div>
      </div>
    </div>
  );
}

function CurrentNavLinks({ onNavigate }: { onNavigate: () => void }) {
  return <NavLinks pathname={usePathname()} onNavigate={onNavigate} />;
}

function CurrentTitle() {
  return <span className="text-[15px] font-medium">{pageTitle(usePathname())}</span>;
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <ul className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                active
                  ? "border border-zinc-200 bg-white font-medium text-zinc-950 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
                  : "border border-transparent text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-white"
              }`}
            >
              <Icon className="size-4 shrink-0" strokeWidth={1.75} />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
