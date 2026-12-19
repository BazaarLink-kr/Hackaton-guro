import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { StageSteps } from "@/components/stage-steps";
import { DbNotice, LoadingText, PageTitle, fmtDate, pillPrimary } from "@/components/ui";
import { listProductsWithLatest } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { categoryKo } from "@/lib/domain/types";
import { targetLabel } from "@/lib/domain/target";
import { isDatabaseConfigured } from "@/lib/prisma";

export default function ProductsPage() {
  return (
    <>
      <StageSteps stage="product" current="register" />
      <PageTitle
        title="제품 등록"
        desc="일본에 팔고 싶은 제품의 정보를 넣어 주세요. 여기 넣은 정보로 팔릴지 확인하고 제안서를 만들어요."
        actions={
          <Link href="/products/new" className={pillPrimary}>
            + 제품 등록
          </Link>
        }
      />
      <Suspense fallback={<LoadingText />}>
        <ProductList />
      </Suspense>
    </>
  );
}

async function ProductList() {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
  const items = await listProductsWithLatest(orgId);

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-panel p-8 text-center text-sm text-zinc-500 dark:border-zinc-800">
        아직 등록된 제품이 없습니다.{" "}
        <Link href="/products/new" className="underline">
          첫 제품을 등록
        </Link>
        하세요.
      </div>
    );
  }

  return (
    <div className="relative overflow-x-auto rounded-2xl border border-zinc-200 bg-panel dark:border-zinc-800">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead className="border-b border-zinc-200 text-xs font-semibold whitespace-nowrap text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
          <tr>
            <th className="px-4 py-3">제품</th>
            <th className="px-4 py-3">카테고리</th>
            <th className="px-4 py-3">타겟</th>
            <th className="px-4 py-3">팔릴지 확인</th>
            <th className="px-4 py-3 text-right">제안</th>
            <th className="px-4 py-3">
              <span className="sr-only">동작</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ product: p, latest, outreachCount }) => (
            <tr key={p.id} className="border-t border-zinc-100 align-top first:border-t-0 dark:border-zinc-800">
              <td className="px-4 py-3">
                <span className="font-semibold">{p.name}</span>
                <span className="block text-xs text-zinc-500">
                  {[p.brand, p.nameJa].filter(Boolean).join(" · ") || "브랜드·일본어명 미입력"}
                </span>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{categoryKo(p.category)}</td>
              <td className="px-4 py-3">
                {p.targetAge || p.targetGender ? targetLabel(p.targetAge, p.targetGender, "ko") : <span className="text-zinc-400">미입력</span>}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {latest ? (
                  <Link href={`/assessments/${latest.id}`} className="hover:underline">
                    <b className="tabular-nums">{latest.score}점</b>
                    <span className="block text-xs text-zinc-500">
                      v{latest.version} · {fmtDate(latest.createdAt)}
                    </span>
                  </Link>
                ) : (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800 dark:bg-amber-900 dark:text-amber-200">아직 확인 전</span>
                )}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">{outreachCount}건</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-2 whitespace-nowrap">
                  <Link
                    href={`/products/${p.id}/edit`}
                    className="rounded-lg border border-zinc-300 px-2.5 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    수정
                  </Link>
                  <Link
                    href={`/market/${p.id}`}
                    className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                  >
                    {latest ? "다시 확인하기" : "팔릴지 확인하기"} →
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
