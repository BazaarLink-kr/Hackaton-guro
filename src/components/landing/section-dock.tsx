"use client";

import { useEffect, useState } from "react";

export type DockItem = { id: string; label: string };

/**
 * 안내 페이지 하단 고정 메뉴. 지금 화면 가운데 걸린 섹션을 강조한다(IntersectionObserver).
 * 마지막 항목(시작하기·ご登録)은 밝은 버튼으로 구분한다.
 */
export function SectionDock({ items, label }: { items: DockItem[]; label: string }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  const last = items.length - 1;

  // 주소에 #섹션을 남기지 않고 이동한다(브라우저 '뒤로'가 섹션 사이를 오가지 않게). 부드러운 이동은 CSS(scroll-behavior)가 정한다
  function goTo(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
    const el = document.getElementById(id);
    if (!el || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    el.scrollIntoView({ block: "start" });
    el.focus({ preventScroll: true }); // 키보드 사용자는 이동한 화면에서 이어서 Tab
    setActive(id);
  }
  return (
    <nav aria-label={label} className="fixed inset-x-0 bottom-3 z-20 flex justify-center px-3 sm:bottom-5">
      <ol className="flex max-w-full items-stretch gap-1 overflow-x-auto rounded-2xl bg-zinc-900/90 p-1.5 shadow-lg ring-1 ring-black/5 backdrop-blur dark:bg-zinc-800/90">
        {items.map((it, i) => {
          const on = active === it.id;
          const cta = i === last;
          return (
            <li key={it.id} className="shrink-0">
              <a
                href={`#${it.id}`}
                onClick={(e) => goTo(e, it.id)}
                aria-current={on ? "true" : undefined}
                className={`flex h-full items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-medium whitespace-nowrap transition-colors sm:px-4 sm:text-sm ${
                  cta
                    ? `bg-white text-zinc-950 hover:bg-zinc-100 ${on ? "ring-2 ring-violet-400" : ""}`
                    : on
                      ? "bg-white/15 text-white"
                      : "text-zinc-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {!cta && <span className={`text-[11px] tabular-nums ${on ? "text-violet-300" : "text-zinc-500"}`}>{String(i + 1).padStart(2, "0")}</span>}
                {it.label}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
