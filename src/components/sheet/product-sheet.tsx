import type { ReactNode } from "react";
import type { SheetView } from "@/lib/domain/sheet-view";

/**
 * 바이어용 제품 시트 (카탈로그 한 쪽). 입력한 항목만 보여 주고, 빈 항목은 칸째 숨긴다.
 * 이미지는 브라우저에서 이미 줄여 올린 WebP라 next/image 최적화를 거치지 않는다.
 */
export function ProductSheet({ v }: { v: SheetView }) {
  const [cover, ...rest] = v.images;
  const meta = [v.volume, v.brand].filter(Boolean).join(" ／ ");

  return (
    <article lang="ja" className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="bg-zinc-700 px-5 py-3 text-center font-serif text-xl tracking-wide text-white sm:text-2xl">{v.categoryJa}</div>

      <div className="flex flex-col gap-6 p-5 sm:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="font-serif text-2xl leading-snug font-bold break-keep sm:text-3xl">{v.title}</h1>
          {v.subtitle && <p className="text-sm text-zinc-500">{v.subtitle}</p>}
          {meta && <p className="text-sm font-semibold tracking-wide text-zinc-500">{meta}</p>}
          {v.positioning && <p className="mt-2 text-base font-bold sm:text-lg">{v.positioning}</p>}
        </header>

        {cover && (
          <div className="flex flex-col gap-3 sm:flex-row">
            {/* eslint-disable-next-line @next/next/no-img-element -- 이미 축소한 이미지, 최적화 비용 회피 */}
            <img
              src={cover.src}
              width={cover.w}
              height={cover.h}
              alt={`${v.title} 製品画像`}
              className="h-auto w-full rounded-lg border border-zinc-200 object-contain sm:w-3/5 dark:border-zinc-800"
            />
            {rest.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:flex sm:w-2/5 sm:flex-col">
                {rest.map((img, i) => (
                  // eslint-disable-next-line @next/next/no-img-element -- 위와 같음
                  <img
                    key={img.src}
                    src={img.src}
                    width={img.w}
                    height={img.h}
                    loading="lazy"
                    alt={`${v.title} 製品画像 ${i + 2}`}
                    className="h-auto w-full rounded-lg border border-zinc-200 object-contain dark:border-zinc-800"
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {v.functions.length > 0 && (
          <Block title="主な機能">
            <ul className="flex flex-col gap-1">
              {v.functions.map((f, i) => (
                <li key={i}>・{f}</li>
              ))}
            </ul>
          </Block>
        )}

        {v.ingredients.length > 0 && (
          <Block title="成分・効能">
            <dl className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {v.ingredients.map((r, i) => (
                <div key={i} className="flex flex-col gap-0.5 px-4 py-2.5 sm:grid sm:grid-cols-[minmax(10rem,1fr)_2fr] sm:gap-4">
                  <dt className="font-semibold">
                    {r.name}
                    {r.amount && <span className="ml-2 text-sm font-normal text-zinc-500">{r.amount}</span>}
                  </dt>
                  {r.effect && <dd className="text-zinc-700 dark:text-zinc-300">{r.effect}</dd>}
                </div>
              ))}
            </dl>
          </Block>
        )}

        {(v.tests.length > 0 || v.certifications.length > 0) && (
          <Block title="試験・認証">
            {v.tests.length > 0 && (
              <ul className="flex flex-col gap-1.5">
                {v.tests.map((t, i) => (
                  <li key={i}>
                    ・{t.item}
                    {t.result && `：${t.result}`}
                    {t.ref && <span className="ml-1 text-sm text-zinc-500">（{t.ref}）</span>}
                  </li>
                ))}
              </ul>
            )}
            {v.certifications.length > 0 && <Chips items={v.certifications} />}
          </Block>
        )}

        {(v.target || v.needs || v.environments.length > 0) && (
          <Block title="ターゲット・使用環境">
            <ul className="flex flex-col gap-1">
              {v.target && <li>・ターゲット：{v.target}</li>}
              {v.needs && <li>・お悩み：{v.needs}</li>}
            </ul>
            {v.environments.length > 0 && <Chips items={v.environments} />}
          </Block>
        )}

        {v.story.length > 0 && (
          <Block title="ブランドストーリー">
            {v.story.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
          </Block>
        )}
      </div>

      <footer className="border-t border-zinc-200 px-5 py-4 text-center text-xs text-zinc-500 sm:px-8 dark:border-zinc-800">
        {v.orgName} · BazaarLink
      </footer>
    </article>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 text-[15px] leading-relaxed">
      <h2 className="border-l-4 border-zinc-700 pl-2 text-base font-bold dark:border-zinc-300">{title}</h2>
      {children}
    </section>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="mt-1 flex flex-wrap gap-2">
      {items.map((c) => (
        <li key={c} className="rounded-full border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-700">
          {c}
        </li>
      ))}
    </ul>
  );
}
