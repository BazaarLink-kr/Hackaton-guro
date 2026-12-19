import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { StageSteps } from "@/components/stage-steps";
import { DbNotice, LoadingText, PageTitle, fmtDate, pillSecondary } from "@/components/ui";
import { listProductsWithLatest } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { scoreGrade } from "@/lib/domain/scoring";
import { categoryKo } from "@/lib/domain/types";
import { isDatabaseConfigured } from "@/lib/prisma";

const GRADE_CLS = {
  high: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  mid: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  low: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
} as const;

export default function MarketPage() {
  return (
    <>
      <StageSteps stage="product" current="market" />
      <PageTitle
        title="팔릴지 확인"
        desc="제품마다 한국에서 얼마나 팔렸는지, 일본에서 얼마나 찾아보는지 넣으면 팔릴 가능성 점수를 알려 줘요. 아직 확인 안 한 제품이 위에 있어요."
        actions={
          <Link href="/products/new" className={pillSecondary}>
            + 제품 등록
          </Link>
        }
      />
      <Suspense fallback={<LoadingText />}>
        <MarketList />
      </Suspense>
    </>
  );
}

async function MarketList() {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
  // 미검증 제품 먼저, 그다음 최근 평가순
  const items = (await listProductsWithLatest(orgId)).sort(
    (a, b) => Number(!!a.latest) - Number(!!b.latest) || (b.latest?.createdAt.getTime() ?? 0) - (a.latest?.createdAt.getTime() ?? 0),
  );

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-panel p-8 text-center text-sm text-zinc-500 dark:border-zinc-800">
        아직 제품이 없어요. 먼저{" "}
        <Link href="/products/new" className="underline">
          제품을 등록
        </Link>
        해 보세요.
      </div>
    );
  }

  return (
    <div className="relative overflow-x-auto rounded-2xl border border-zinc-200 bg-panel dark:border-zinc-800">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead className="border-b border-zinc-200 text-xs font-semibold whitespace-nowrap text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
          <tr>
            <th className="px-4 py-3">제품</th>
            <th className="px-4 py-3">팔릴 가능성 점수</th>
            <th className="px-4 py-3 text-right">채우면 오르는 항목</th>
            <th className="px-4 py-3">몇 번째 확인 · 날짜</th>
            <th className="px-4 py-3">
              <span className="sr-only">동작</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ product: p, latest }) => {
            const grade = latest ? scoreGrade(latest.score) : null;
            return (
              <tr key={p.id} className="border-t border-zinc-100 align-top first:border-t-0 dark:border-zinc-800">
                <td className="px-4 py-3">
                  <span className="font-semibold">{p.name}</span>
                  <span className="block text-xs text-zinc-500">
                    {categoryKo(p.category)}
                    {p.brand && ` · ${p.brand}`}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {latest && grade ? (
                    <>
                      <b className="tabular-nums">{latest.score}점</b>{" "}
                      <span className={`rounded px-1.5 py-0.5 text-xs ${GRADE_CLS[grade.tone]}`}>{grade.label}</span>
                    </>
                  ) : (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800 dark:bg-amber-900 dark:text-amber-200">아직 확인 전</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{latest ? `${latest.missing}개` : <span className="text-zinc-400">—</span>}</td>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                  {latest ? `${latest.version}번째 · ${fmtDate(latest.createdAt)}` : <span className="text-zinc-400">—</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2 whitespace-nowrap">
                    {latest && (
                      <Link
                        href={`/assessments/${latest.id}`}
                        className="rounded-lg border border-zinc-300 px-2.5 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                      >
                        결과 보기
                      </Link>
                    )}
                    <Link
                      href={`/market/${p.id}`}
                      className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                    >
                      {latest ? "다시 확인하기" : "확인하기"} →
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
