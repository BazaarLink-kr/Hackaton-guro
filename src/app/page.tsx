import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Card, DbNotice, LoadingText, ScoreBadge, fmtDate } from "@/components/ui";
import { listAssessments } from "@/lib/assessments";
import { isDatabaseConfigured } from "@/lib/prisma";

// cacheComponents: 정적 헤더는 프리렌더, DB 조회 목록은 요청 시점에 스트리밍
export default function Home() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">수요 평가 · 제안서 초안</h1>
          <p className="text-sm text-zinc-500">
            객관적인 수요 수치를 근거로 일본 바이어 제안서(한/일) 초안을 만들고 이력을 관리합니다.
          </p>
        </div>
        <Link
          href="/assessments/new"
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
        >
          + 새 평가
        </Link>
      </div>

      <Suspense fallback={<LoadingText />}>
        <AssessmentList />
      </Suspense>
    </>
  );
}

async function AssessmentList() {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;

  const rows = await listAssessments();

  return (
    <Card title={`최근 평가 (${rows.length})`}>
      {rows.length === 0 ? (
        <p className="text-sm text-zinc-500">
          아직 평가가 없습니다.{" "}
          <Link href="/assessments/new" className="underline">
            첫 평가를 만들어 보세요.
          </Link>
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-zinc-500">
              <tr>
                <th className="py-2 font-normal">제품</th>
                <th className="py-2 font-normal">카테고리</th>
                <th className="py-2 font-normal">수요 스코어</th>
                <th className="py-2 text-right font-normal">키워드</th>
                <th className="py-2 text-right font-normal">평가일</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="py-2.5">
                    <Link href={`/assessments/${r.id}`} className="font-medium hover:underline">
                      {r.product.name}
                    </Link>
                    {r.product.nameJa && <span className="ml-2 text-xs text-zinc-500">{r.product.nameJa}</span>}
                  </td>
                  <td className="text-zinc-500">{r.product.category}</td>
                  <td>
                    <ScoreBadge score={r.score} />
                  </td>
                  <td className="text-right tabular-nums">{r._count.keywords}</td>
                  <td className="text-right text-zinc-500">{fmtDate(r.createdAt)}</td>
                  <td className="text-right">
                    <Link href={`/assessments/new?productId=${r.product.id}`} className="text-xs text-zinc-500 hover:underline">
                      재평가
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
