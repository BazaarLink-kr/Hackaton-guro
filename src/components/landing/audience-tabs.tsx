"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

type Audience = "seller" | "buyer";

const TABS: { audience: Audience; href: string; label: string; lang?: string }[] = [
  { audience: "seller", href: "/welcome", label: "판매자" },
  { audience: "buyer", href: "/welcome?for=buyer", label: "バイヤーの方", lang: "ja" },
];

/**
 * 판매자/바이어 탭. 누르면 해당 안내의 첫 화면(소개)부터 보인다.
 * - 다른 대상으로 바뀌면: 내용이 바뀐 뒤 맨 위로 (스크롤 위치가 남아 중간 화면이 보이지 않게)
 * - 지금 보고 있는 탭을 누르면: 맨 위로 이동
 */
export function AudienceTabs({ audience }: { audience: Audience }) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [audience]);

  return (
    <nav aria-label="대상 선택" className="flex rounded-lg bg-zinc-100 p-1 text-sm dark:bg-zinc-900">
      {TABS.map((t) => {
        const active = t.audience === audience;
        return (
          <Link
            key={t.audience}
            href={t.href}
            lang={t.lang}
            scroll={false}
            aria-current={active ? "page" : undefined}
            onClick={(e) => {
              if (!active) return;
              e.preventDefault();
              window.scrollTo({ top: 0 });
            }}
            className={`rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${active ? "bg-white shadow-sm dark:bg-zinc-800" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
