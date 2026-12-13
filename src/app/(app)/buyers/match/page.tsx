import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { inputCls } from "@/components/input-styles";
import { StageSteps } from "@/components/stage-steps";
import { Card, DbNotice, LoadingText, PageTitle, pillSecondary } from "@/components/ui";
import { getAssessment, listBuyers, listProductsWithLatest, proposedBuyerIds } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { matchBuyersForProduct } from "@/lib/domain/segment-match";
import { categoryKo, toCategory } from "@/lib/domain/types";
import { isDatabaseConfigured } from "@/lib/prisma";

type Props = PageProps<"/buyers/match">;

const PRIORITY_CLS = {
  A: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  B: "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200",
  C: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
} as const;

export default function BuyerMatchPage({ searchParams }: Props) {
  return (
    <>
      <StageSteps stage="buyer" current="match" />
      <PageTitle
        title="바이어 매칭"
        desc="시장성 검증을 마친 제품마다, 세그먼트 우선순위·카테고리 선호·적합도 메모와 제품의 수요 근거를 맞대어 제안할 바이어 순서를 추천합니다."
        actions={
          <Link href="/buyers/segments" className={pillSecondary}>
            세그먼트 기준 수정
          </Link>
        }
      />
      <Suspense fallback={<LoadingText />}>
        <Matches searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Matches({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
  const sp = await searchParams;

  const [items, buyers] = await Promise.all([listProductsWithLatest(orgId), listBuyers(orgId)]);
  const verified = items.filter((i) => i.latest);
  if (verified.length === 0 || buyers.length === 0) {
    return (
      <Card>
        <p className="py-6 text-center text-sm text-zinc-500">
          {verified.length === 0 ? (
            <>
              매칭할 제품이 없습니다. 먼저{" "}
              <Link href="/market" className="underline">
                시장성 검증
              </Link>
              을 마치세요.
            </>
          ) : (
            <>
              등록된 바이어가 없습니다. 먼저{" "}
              <Link href="/buyers/new" className="underline">
                바이어를 등록
              </Link>
              하세요.
            </>
          )}
        </p>
      </Card>
    );
  }

  const selected = verified.find((i) => i.product.id === sp.productId) ?? verified[0];
  const [a, proposed] = await Promise.all([getAssessment(orgId, selected.latest!.id), proposedBuyerIds(orgId, selected.product.id)]);
  const hasKoreaRecord = !!a && (a.oliveYoungRank !== null || a.reviewCount !== null || a.monthlySales !== null);
  const hasTrendSignal = !!a && !!(a.trendNote || a.newsLine);
  const matches = matchBuyersForProduct({ category: toCategory(selected.product.category), hasKoreaRecord, hasTrendSignal }, buyers, proposed);
  const emailOf = new Map(buyers.map((b) => [b.id, b.email]));
  const open = matches.filter((m) => !m.alreadyProposed).length;

  return (
    <>
      {/* JS 없이 동작하는 GET 폼 */}
      <form action="/buyers/match" className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-64 flex-col gap-1 text-sm">
          <span className="font-semibold">제품</span>
          <select name="productId" defaultValue={selected.product.id} className={inputCls}>
            {verified.map((i) => (
              <option key={i.product.id} value={i.product.id}>
                {i.product.name} — {i.latest!.score}점
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          매칭 보기
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-zinc-200 bg-panel p-4 text-sm dark:border-zinc-800">
        <span>
          <b>{selected.product.name}</b> <span className="text-zinc-500">{categoryKo(selected.product.category)}</span>
        </span>
        <Link href={`/assessments/${selected.latest!.id}`} className="hover:underline">
          수요 스코어 <b>{selected.latest!.score}점</b> (v{selected.latest!.version})
        </Link>
        <span className="text-zinc-500">
          한국 실적 {hasKoreaRecord ? "있음" : "미입력"} · 화제성·뉴스 {hasTrendSignal ? "있음" : "미입력"}
        </span>
        <span className="text-zinc-500">
          바이어 {matches.length}명 중 미제안 {open}명
        </span>
      </div>

      <div className="relative overflow-x-auto rounded-2xl border border-zinc-200 bg-panel dark:border-zinc-800">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-zinc-200 text-xs font-semibold whitespace-nowrap text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">바이어</th>
              <th className="px-4 py-3">세그먼트</th>
              <th className="px-4 py-3">매칭 근거</th>
              <th className="px-4 py-3 text-right">매칭 점수</th>
              <th className="px-4 py-3">
                <span className="sr-only">동작</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {matches.map((m, i) => {
              return (
                <tr key={m.buyerId} className={`border-t border-zinc-100 align-top first:border-t-0 dark:border-zinc-800 ${m.alreadyProposed ? "text-zinc-500" : ""}`}>
                  <td className="px-4 py-3 tabular-nums">{i + 1}</td>
                  <td className="px-4 py-3">
                    <span className="font-semibold">{m.companyName}</span>
                    <span className="block text-xs text-zinc-500">{emailOf.get(m.buyerId) ?? "이메일 미등록"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`mr-1.5 rounded px-1.5 py-0.5 text-xs font-semibold ${PRIORITY_CLS[m.priority]}`}>{m.priority}</span>
                    {m.segmentName}
                  </td>
                  <td className="px-4 py-3 text-xs">{m.reasons.join(" · ")}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{m.score}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                      {m.alreadyProposed && <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs dark:bg-zinc-800">제안함</span>}
                      <Link
                        href={`/proposals/new?productId=${selected.product.id}&buyerId=${m.buyerId}`}
                        className={
                          m.alreadyProposed
                            ? "rounded-lg border border-zinc-300 px-2.5 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                            : "rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                        }
                      >
                        {m.alreadyProposed ? "다시 제안" : "제안 작성 →"}
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-zinc-500">
        매칭 점수는 정렬용 상대값입니다 (우선순위 A 30 · B 20 · C 10, 카테고리 선호 일치 +30, 실적·화제성 중시 세그먼트 +20, 미제안 +20). 이미
        제안한 바이어는 뒤로 갑니다. 기준은 세그먼트의 카테고리 선호·타겟 적합도 메모에서 바꿀 수 있습니다.
      </p>
    </>
  );
}
