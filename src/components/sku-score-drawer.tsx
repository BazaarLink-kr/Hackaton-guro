"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ScoreCard } from "@/components/score-card";
import { scoreGrade, type ScoreResult } from "@/lib/domain/scoring";

export type SkuItem = {
  id: string;
  productId: string;
  name: string;
  nameJa: string | null;
  brand: string | null;
  category: string;
  score: ScoreResult;
  createdAt: string;
  outreachCount: number;
};

const BAR = { high: "bg-emerald-500", mid: "bg-amber-500", low: "bg-zinc-400" };

/** 최근 평가 목록 — SKU 클릭 시 페이지 이탈 없이 우측 드로어로 스코어 표시 */
export function RecentAssessments({ items }: { items: SkuItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = items.find((i) => i.id === openId) ?? null;

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-zinc-500">
            <tr>
              <th className="py-2 font-normal">제품 (SKU)</th>
              <th className="py-2 font-normal">브랜드 / 카테고리</th>
              <th className="w-48 py-2 font-normal">총점</th>
              <th className="py-2 font-normal">누락</th>
              <th className="py-2 text-right font-normal">평가 일시</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => {
              const tone = scoreGrade(r.score.total).tone;
              return (
                <tr key={r.id} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => setOpenId(r.id)}
                      className="text-left font-medium text-sky-700 hover:underline dark:text-sky-400"
                    >
                      {r.name}
                    </button>
                    {r.nameJa && <span className="block text-xs text-zinc-500">{r.nameJa}</span>}
                  </td>
                  <td className="text-zinc-500">
                    {r.brand ?? "—"} / {r.category}
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="w-8 text-right font-semibold tabular-nums">{r.score.total}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <div className={`h-full ${BAR[tone]}`} style={{ width: `${r.score.total}%` }} />
                      </div>
                    </div>
                  </td>
                  <td>
                    {r.score.missing.length > 0 ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                        보완 필요 {r.score.missing.length}
                      </span>
                    ) : (
                      <span className="text-xs text-emerald-600">없음</span>
                    )}
                  </td>
                  <td className="text-right text-xs text-zinc-500">{r.createdAt}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <SkuScoreDrawer item={open} onClose={() => setOpenId(null)} />
    </>
  );
}

/** SKU 스코어 상세 드로어: 총점·카테고리 막대·근거·누락 + 바로가기 */
export function SkuScoreDrawer({ item, onClose }: { item: SkuItem | null; onClose: () => void }) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={`${item.name} 스코어`}>
      <button type="button" aria-label="닫기" className="absolute inset-0 bg-black/30" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-md flex-col gap-5 overflow-y-auto bg-white p-6 shadow-xl dark:bg-zinc-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-zinc-500">
              {item.brand ?? "—"} · {item.category} · {item.createdAt}
            </p>
            <h2 className="text-lg font-semibold">{item.name}</h2>
            {item.nameJa && <p className="text-sm text-zinc-500">{item.nameJa}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-md px-2 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            ✕
          </button>
        </div>

        <ScoreCard score={item.score} />

        <div className="flex flex-col gap-2 border-t border-zinc-200 pt-4 text-sm dark:border-zinc-800">
          <DrawerLink href={`/assessments/${item.id}`} primary>
            상세 · 초안 편집 열기
          </DrawerLink>
          <DrawerLink href={`/assessments/new?productId=${item.productId}`}>이 SKU로 재평가</DrawerLink>
          <DrawerLink href={`/follow-ups?productId=${item.productId}`}>
            신규 제안 만들기 {item.outreachCount > 0 && <span className="text-xs text-zinc-500">(제안 기록 {item.outreachCount}건)</span>}
          </DrawerLink>
        </div>
      </aside>
    </div>
  );
}

function DrawerLink({ href, children, primary }: { href: string; children: React.ReactNode; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={`rounded-lg px-4 py-2.5 text-center ${
        primary
          ? "bg-zinc-900 font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
          : "border border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
      }`}
    >
      {children}
    </Link>
  );
}
