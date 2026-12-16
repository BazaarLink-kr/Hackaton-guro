"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

export type DockItem = { id: string; label: string };

/**
 * 안내 페이지 하단 고정 메뉴. 지금 화면 가운데 걸린 섹션을 강조한다(IntersectionObserver).
 * 마지막 항목(시작하기·ご登録)은 밝은 버튼으로 구분한다. 오른쪽에 맨 위로 버튼.
 */
export function SectionDock({ items, label, topLabel }: { items: DockItem[]; label: string; topLabel: string }) {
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
  const showTop = active !== items[0]?.id;

  // 주소에 #섹션을 남기지 않고 이동한다(브라우저 '뒤로'가 섹션 사이를 오가지 않게). 부드러운 이동은 CSS(scroll-behavior)가 정한다
  function goTo(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
    const el = document.getElementById(id);
    if (!el || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    el.scrollIntoView({ block: "start" });
    el.focus({ preventScroll: true }); // 키보드 사용자는 이동한 화면에서 이어서 Tab
    setActive(id);
  }
  // 맨 위로: 첫 화면으로 올리고 포커스도 그 화면으로
  function toTop() {
    window.scrollTo({ top: 0 });
    document.getElementById(items[0].id)?.focus({ preventScroll: true });
    setActive(items[0].id);
  }

  return (
    <nav aria-label={label} className="fixed inset-x-0 bottom-3 z-20 flex justify-center px-3 sm:bottom-5">
      {/* 메뉴바는 늘 가운데. 맨 위로 버튼은 그 오른쪽에 따로 띄워, 나타나고 사라질 때 메뉴바가 밀리지 않게 */}
      <div className="relative flex min-w-0">
        <ol className="flex min-w-0 items-stretch gap-1 overflow-x-auto rounded-2xl bg-zinc-900/90 p-1.5 shadow-lg ring-1 ring-black/5 backdrop-blur dark:bg-zinc-800/90">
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
                  {!cta && <span className={`hidden text-[11px] tabular-nums sm:inline ${on ? "text-violet-300" : "text-zinc-500"}`}>{String(i + 1).padStart(2, "0")}</span>}
                  {it.label}
                </a>
              </li>
            );
          })}
        </ol>
        {/* 첫 화면에서는 숨김(invisible: 화면·키보드 모두에서 빠짐), 두 번째 화면부터 보임.
            sm 이상은 메뉴바 오른쪽, 휴대폰은 폭이 모자라 메뉴바 오른쪽 끝 위에 띄운다 */}
        <button
          type="button"
          onClick={toTop}
          aria-label={topLabel}
          title={topLabel}
          className={`absolute right-0 bottom-full mb-2 flex size-11 items-center sm:inset-y-0 sm:right-auto sm:left-full sm:mb-0 sm:ml-2 sm:aspect-square sm:size-auto justify-center rounded-2xl bg-zinc-900/90 text-white shadow-lg ring-1 ring-black/5 backdrop-blur transition-[opacity,translate,visibility] duration-200 hover:bg-zinc-800 motion-reduce:transition-none dark:bg-zinc-800/90 dark:hover:bg-zinc-700 ${
            showTop ? "visible translate-y-0 opacity-100" : "invisible translate-y-2 opacity-0"
          }`}
        >
          <ArrowUp className="size-5" aria-hidden />
        </button>
      </div>
    </nav>
  );
}
