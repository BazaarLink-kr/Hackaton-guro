"use client";

import { Suspense, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChartColumn,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  Funnel,
  Handshake,
  House,
  Lightbulb,
  Menu,
  PackagePlus,
  ReceiptText,
  Repeat,
  SearchCheck,
  Send,
  Users,
  type LucideIcon,
} from "lucide-react";
import { STEP_HINT, navHint } from "@/lib/domain/hints";

type NavItem = { href: string; label: string; icon: LucideIcon; match: (p: string) => boolean };
/** 수출 단계: 하위 메뉴가 여러 개면 그룹, 하나면 번호 붙은 단일 링크 */
type NavEntry = { step: number | null; label: string; items: NavItem[] };

const NAV: NavEntry[] = [
  { step: null, label: "홈", items: [{ href: "/", label: "홈", icon: House, match: (p) => p === "/" }] },
  {
    step: 1,
    label: "제품",
    items: [
      { href: "/products", label: "제품등록", icon: PackagePlus, match: (p) => p.startsWith("/products") },
      { href: "/market", label: "시장성 검증", icon: SearchCheck, match: (p) => p.startsWith("/market") || p.startsWith("/assessments/") },
      { href: "/proposals", label: "제안", icon: Send, match: (p) => p.startsWith("/proposals") || p.startsWith("/outreach/") },
    ],
  },
  {
    step: 2,
    label: "바이어",
    items: [
      // 세그먼트 관리(고급)·직접 등록은 내 바이어 화면 안에서 들어간다
      { href: "/buyers", label: "내 바이어", icon: Users, match: (p) => p.startsWith("/buyers") && !p.startsWith("/buyers/match") },
      { href: "/buyers/match", label: "바이어 매칭", icon: Handshake, match: (p) => p.startsWith("/buyers/match") },
    ],
  },
  {
    step: 3,
    label: "수주·회수",
    items: [
      { href: "/orders/quotes", label: "견적", icon: FileText, match: (p) => p.startsWith("/orders/quotes") },
      {
        href: "/orders",
        label: "발주·회수",
        icon: ReceiptText,
        match: (p) => p.startsWith("/orders") && !p.startsWith("/orders/quotes") && !p.startsWith("/orders/reorder"),
      },
      { href: "/orders/reorder", label: "재발주", icon: Repeat, match: (p) => p.startsWith("/orders/reorder") },
    ],
  },
  {
    step: 4,
    label: "성과 검증",
    items: [
      { href: "/insights", label: "전체 퍼널", icon: Funnel, match: (p) => p === "/insights" },
      { href: "/insights/segments", label: "세그먼트 성과", icon: ChartColumn, match: (p) => p.startsWith("/insights/segments") },
      { href: "/insights/evidence", label: "수요 근거 성과", icon: Lightbulb, match: (p) => p.startsWith("/insights/evidence") },
    ],
  },
];

/**
 * 좌측 사이드바 + 흰색 메인 패널 레이아웃.
 * 페이지 이름은 각 페이지 제목(h1)이 보여주므로 상단 바는 두지 않는다.
 * 데스크톱: 사이드바 하단 [접기]로 아이콘 레일(w-16) ↔ 펼침 전환. 모바일: 햄버거 → 왼쪽 드로어(바깥 클릭·이동 시 닫힘).
 */
export function AppShell({ children, account }: { children: ReactNode; account: ReactNode }) {
  const [rail, setRail] = useState(false); // 데스크톱: 접기
  const [mobileOpen, setMobileOpen] = useState(false); // 모바일: 드로어
  const closeMobile = () => setMobileOpen(false);

  const sidebar = (variant: "desktop" | "mobile") => {
    const compact = variant === "desktop" && rail;
    return (
      <nav className={`flex h-full flex-col gap-6 py-5 ${compact ? "items-center px-2" : "px-4"}`}>
        <Link href="/" className={`flex items-center gap-2.5 ${compact ? "" : "px-2"}`} onClick={closeMobile} title="홈">
          <Image src="/logo.png" alt="BazaarLink" width={32} height={32} priority className="size-8 shrink-0 rounded-full" />
          {!compact && (
            <span className="flex flex-col leading-tight">
              <span className="font-semibold tracking-tight">BazaarLink</span>
              <span className="text-[11px] tracking-tight whitespace-nowrap text-zinc-500">K-뷰티 일본 수출 AGENT</span>
              <span className="text-[11px] tracking-tight whitespace-nowrap text-violet-600 dark:text-violet-400">Guro 해커톤 ver.</span>
            </span>
          )}
        </Link>
        {/* 메뉴가 화면보다 길면 이 영역만 스크롤해 하단 [접기/펼치기] 버튼이 항상 보이게 한다 */}
        <div className={`-my-1 min-h-0 flex-1 overflow-y-auto py-1 [scrollbar-width:thin] ${compact ? "w-full" : ""}`}>
          <Suspense fallback={<NavLinks pathname="" compact={compact} onNavigate={closeMobile} />}>
            <CurrentNavLinks compact={compact} onNavigate={closeMobile} />
          </Suspense>
        </div>

        {/* 하단: 계정(회사·로그아웃) + 데스크톱 [접기/펼치기] */}
        <div
          data-compact={compact}
          className={`group flex shrink-0 flex-col gap-1 border-t border-zinc-200 pt-3 dark:border-zinc-800 ${compact ? "items-center" : ""}`}
        >
          <div className={compact ? "" : "px-1"}>{account}</div>
          {variant === "desktop" && (
            <button
              type="button"
              onClick={() => setRail((r) => !r)}
              aria-label={rail ? "메뉴 펼치기" : "메뉴 접기"}
              title={rail ? "펼치기" : "접기"}
              className={`flex items-center gap-2.5 rounded-lg text-sm text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-white ${
                compact ? "p-2.5" : "w-full px-3 py-2"
              }`}
            >
              {rail ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
              {!compact && "접기"}
            </button>
          )}
        </div>
      </nav>
    );
  };

  return (
    <div className="flex min-h-dvh">
      {/* 데스크톱 사이드바 */}
      <aside className={`hidden shrink-0 transition-[width] duration-200 md:block ${rail ? "w-16" : "w-60"}`}>
        <div className={`sticky top-0 h-dvh ${rail ? "w-16" : "w-60"}`}>{sidebar("desktop")}</div>
      </aside>

      {/* 모바일 드로어 */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label="메뉴 닫기" className="absolute inset-0 bg-black/30" onClick={closeMobile} />
          <aside className="relative h-full w-64 bg-background shadow-xl">{sidebar("mobile")}</aside>
        </div>
      )}

      {/* 메인 패널 */}
      <div className="min-w-0 flex-1 p-2 md:pl-0">
        <div className="flex min-h-[calc(100dvh-1rem)] flex-col overflow-hidden rounded-xl border border-zinc-200 bg-panel shadow-sm dark:border-zinc-800">
          {/* 모바일 전용: 메뉴 열기 */}
          <div className="flex h-12 shrink-0 items-center border-b border-zinc-200 px-3 md:hidden dark:border-zinc-800">
            <button
              type="button"
              aria-label="메뉴 열기"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              <Menu className="size-5" strokeWidth={1.75} />
            </button>
          </div>
          <div className="flex-1">{children}</div>
        </div>
      </div>
    </div>
  );
}

const noopSubscribe = () => () => {};

// 단계 그룹 접기 상태: 브라우저(localStorage)에 접힌 단계 번호 목록으로 저장. 서버 렌더는 모두 펼친 상태.
const COLLAPSE_KEY = "nav-collapsed-steps";
const collapseListeners = new Set<() => void>();
function readCollapsed(): string {
  try {
    return localStorage.getItem(COLLAPSE_KEY) ?? "";
  } catch {
    return "";
  }
}
function subscribeCollapsed(cb: () => void) {
  collapseListeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === COLLAPSE_KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    collapseListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}
function toggleCollapsed(step: number) {
  const set = new Set(readCollapsed().split(",").filter(Boolean));
  const key = String(step);
  if (set.has(key)) set.delete(key);
  else set.add(key);
  try {
    localStorage.setItem(COLLAPSE_KEY, [...set].sort().join(","));
  } catch {
    // 저장 불가(사생활 보호 모드 등)면 이번 화면에서만 반영되지 않음
  }
  collapseListeners.forEach((l) => l());
}

function CurrentNavLinks({ compact, onNavigate }: { compact: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  // 운영(Vercel 캐시)에서 루트 경로의 서버 렌더가 다른 경로로 판정되어 '홈' 활성 표시가 빠지는 경우가 있음.
  // 하이드레이션은 속성 불일치를 고치지 않으므로, 하이드레이션 직후 한 번 다시 마운트해 브라우저 경로 기준으로 그린다.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return <NavLinks key={hydrated ? "client" : "server"} pathname={pathname} compact={compact} onNavigate={onNavigate} />;
}

function NavLinks({ pathname, compact, onNavigate }: { pathname: string; compact: boolean; onNavigate: () => void }) {
  const uid = useId();
  const collapsed = new Set(useSyncExternalStore(subscribeCollapsed, readCollapsed, () => "").split(",").filter(Boolean));
  const link = ({ href, label, icon: Icon, match }: NavItem, opts: { step?: number | null; indent?: boolean } = {}) => {
    const active = match(pathname);
    return (
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        aria-label={compact ? (opts.step ? `${opts.step}단계 ${label}` : label) : undefined}
        title={compact ? `${label} — ${navHint(href)}` : navHint(href) || undefined}
        className={`flex items-center gap-2.5 rounded-lg ${compact ? "p-2.5" : `py-2 pr-3 ${opts.indent ? "pl-8" : "pl-3"}`} text-[15px] transition-colors ${
          active
            ? "border border-zinc-200 bg-white font-semibold text-zinc-950 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
            : "border border-transparent text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-white"
        }`}
      >
        {!compact && opts.step ? <StepBadge step={opts.step} /> : <Icon className="size-4 shrink-0" strokeWidth={1.75} />}
        {!compact && label}
      </Link>
    );
  };

  return (
    <ul className={`flex flex-col gap-1 ${compact ? "items-center" : ""}`}>
      {NAV.map((entry, i) => {
        const divider = compact && i > 0 ? "mt-1 border-t border-zinc-200 pt-2 dark:border-zinc-800" : "";
        // 하위 메뉴 하나: 번호 붙은 단일 링크
        if (entry.items.length === 1) {
          return (
            <li key={entry.label} className={divider}>
              {link(entry.items[0], { step: entry.step })}
            </li>
          );
        }
        const groupLabel = entry.step ? `${entry.step}단계 ${entry.label}` : entry.label;
        const folded = entry.step !== null && collapsed.has(String(entry.step));
        const hasActive = entry.items.some((item) => item.match(pathname));
        // 펼친 사이드바: 접힌 그룹이라도 현재 화면 메뉴는 남겨 위치를 잃지 않게 한다.
        // 아이콘 레일: 접힌 그룹은 단계 버튼만 보이고, 현재 화면이 그 안에 있으면 단계 버튼을 활성으로 표시한다.
        const shown = !folded ? entry.items : compact ? [] : entry.items.filter((item) => item.match(pathname));
        const listId = `${uid}-group-${entry.step ?? i}`;
        const stepHint = entry.step ? STEP_HINT[entry.step as 1 | 2 | 3 | 4] : "";
        return (
          <li key={entry.label} className={`${divider} ${compact ? "flex flex-col items-center gap-1" : ""}`}>
            {compact ? (
              <button
                type="button"
                onClick={() => entry.step !== null && toggleCollapsed(entry.step)}
                aria-expanded={!folded}
                aria-controls={listId}
                aria-label={`${groupLabel} ${folded ? "펼치기" : "접기"}`}
                title={`${entry.label} — ${stepHint} (${folded ? "펼치기" : "접기"})`}
                className={`flex items-center justify-center rounded-lg p-2.5 transition-colors ${
                  folded && hasActive
                    ? "border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
                    : "border border-transparent hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60"
                }`}
              >
                {entry.step && <StepBadge step={entry.step} />}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => entry.step !== null && toggleCollapsed(entry.step)}
                aria-expanded={!folded}
                aria-controls={listId}
                title={`${stepHint} (${folded ? "펼치기" : "접기"})`}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 pt-2 pb-1 text-left text-[15px] font-semibold text-zinc-800 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
              >
                {entry.step && <StepBadge step={entry.step} />}
                {entry.label}
                <ChevronDown
                  aria-hidden
                  className={`ml-auto size-4 text-zinc-400 transition-transform ${folded ? "-rotate-90" : ""}`}
                  strokeWidth={1.75}
                />
              </button>
            )}
            <ul id={listId} aria-label={groupLabel} className={`flex flex-col gap-1 ${compact ? "items-center" : ""} ${shown.length === 0 ? "hidden" : ""}`}>
              {shown.map((item) => (
                <li key={item.href}>{link(item, { indent: true })}</li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}

function StepBadge({ step }: { step: number }) {
  return (
    <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-violet-600 text-[10px] leading-none font-bold text-white dark:bg-violet-500">
      {step}
    </span>
  );
}
