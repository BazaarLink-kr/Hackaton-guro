import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { inputCls } from "@/components/input-styles";
import { OutreachSummaryTable } from "@/components/outreach-summary-table";
import { Card, DbNotice, LoadingText } from "@/components/ui";
import { listBuyers, listOutreaches, toOutreachRow } from "@/lib/assessments";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

type Props = PageProps<"/follow-ups">;

export default function FollowUpsPage({ searchParams }: Props) {
  return (
    <>
      <div>
        <h1 className="text-[28px] font-bold tracking-tight">신규 제안</h1>
        <p className="text-sm text-zinc-500">
          기존 평가·초안을 바탕으로 후속 제안을 작성합니다. 작성 시 새 평가·초안 버전과 제안 기록이 함께 생성됩니다.
        </p>
      </div>
      <Suspense fallback={<LoadingText />}>
        <FollowUps searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function FollowUps({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;

  const sp = await searchParams;
  const productId = typeof sp.productId === "string" && sp.productId ? sp.productId : null;
  const productFilter = productId ? { assessment: { productId } } : {};

  const [needed, history, products, buyers, product] = await Promise.all([
    listOutreaches({ ...productFilter, followUpStatus: { in: ["NEEDED", "NEEDS_INFO"] } }),
    productId ? listOutreaches(productFilter) : Promise.resolve([]),
    prisma.product.findMany({ orderBy: { updatedAt: "desc" }, select: { id: true, name: true } }),
    listBuyers(),
    productId ? prisma.product.findUnique({ where: { id: productId }, select: { name: true } }) : null,
  ]);

  return (
    <>
      {product && (
        <p className="flex items-center gap-3 rounded-lg bg-sky-50 p-3 text-sm text-sky-800 dark:bg-sky-950 dark:text-sky-200">
          SKU: <b>{product.name}</b> 기준으로 보는 중
          <Link href="/follow-ups" className="text-xs underline">
            전체 보기
          </Link>
        </p>
      )}

      <Card title={`신규 제안이 필요한 제안 (${needed.length})`}>
        {needed.length === 0 ? (
          <p className="text-sm text-zinc-500">
            &lsquo;신규 제안 필요&rsquo; 또는 &lsquo;보완 필요&rsquo; 상태인 제안이 없습니다. 홈의 제안 상황 Summary에서 상태를
            바꿀 수 있습니다.
          </p>
        ) : (
          <OutreachSummaryTable rows={needed.map(toOutreachRow)} showFilters={false} />
        )}
      </Card>

      <Card title="다른 바이어에게 제안하기">
        {products.length === 0 || buyers.length === 0 ? (
          <p className="text-sm text-zinc-500">
            {products.length === 0 ? (
              <>
                먼저 <Link href="/assessments/new" className="underline">평가</Link>를 만드세요.
              </>
            ) : (
              <>
                먼저 <Link href="/buyers/new" className="underline">바이어</Link>를 등록하세요.
              </>
            )}
          </p>
        ) : (
          // JS 없이 동작하는 GET 폼 → 제품 수요 검증 화면으로 프리필 진입
          <form action="/assessments/new" className="flex flex-wrap items-end gap-3">
            <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm">
              <span className="font-semibold">제품 (SKU)</span>
              <select name="productId" defaultValue={productId ?? ""} required className={inputCls}>
                <option value="" disabled>
                  선택
                </option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm">
              <span className="font-semibold">대상 바이어</span>
              <select name="buyerId" defaultValue="" required className={inputCls}>
                <option value="" disabled>
                  선택
                </option>
                {buyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    [{b.segment.priority}] {b.companyName} — {b.segment.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              제안 작성 →
            </button>
          </form>
        )}
      </Card>

      {productId && (
        <Card title={`이 SKU의 전체 제안 이력 (${history.length})`}>
          <OutreachSummaryTable rows={history.map(toOutreachRow)} showProduct={false} />
        </Card>
      )}
    </>
  );
}
