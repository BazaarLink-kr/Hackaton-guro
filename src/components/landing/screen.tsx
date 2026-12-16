import type { ReactNode } from "react";

/** 안내 페이지의 한 화면(섹션). 최소 높이 = 화면 - 상단(4rem). 하단 메뉴에 가리지 않게 아래 여백을 둔다 */
export function Screen({ id, eyebrow, title, desc, center, hero, children }: {
  id: string;
  /** 첫 화면: 제목을 h1·더 크게 */
  hero?: boolean;
  eyebrow?: string;
  title: ReactNode;
  desc?: ReactNode;
  center?: boolean;
  children?: ReactNode;
}) {
  const Heading = hero ? "h1" : "h2";
  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      className={`flex outline-none min-h-[calc(100dvh-4rem)] snap-start flex-col justify-center gap-8 pt-14 pb-32 ${center ? "items-center text-center" : ""}`}
    >
      <div className={`flex flex-col gap-3 ${center ? "items-center" : ""}`}>
        {eyebrow && <p className="text-sm font-semibold tracking-wide text-violet-700 dark:text-violet-400">{eyebrow}</p>}
        <Heading id={`${id}-title`} className={`font-bold tracking-tight text-balance ${hero ? "text-4xl sm:text-6xl sm:leading-[1.12]" : "text-3xl sm:text-[40px] sm:leading-[1.2]"}`}>
          {title}
        </Heading>
        {desc && <p className="max-w-2xl text-[15px] leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">{desc}</p>}
      </div>
      {children}
    </section>
  );
}

export const btnPrimary =
  "inline-flex items-center justify-center rounded-lg bg-zinc-950 px-5 py-3 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200";
export const btnSecondary =
  "inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800";
export const cardCls = "rounded-2xl border border-zinc-200 bg-panel p-6 dark:border-zinc-800";
