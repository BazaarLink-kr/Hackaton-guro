import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { inputCls } from "@/components/input-styles";
import { OutreachSummaryTable } from "@/components/outreach-summary-table";
import { StageSteps } from "@/components/stage-steps";
import { Card, DbNotice, LoadingText, PageTitle, pillPrimary } from "@/components/ui";
import { listBuyers, listOutreaches, toOutreachRow } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { productScope } from "@/lib/org-scope";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

type Props = PageProps<"/proposals">;

export default function ProposalsPage({ searchParams }: Props) {
  return (
    <>
      <StageSteps stage="product" current="proposal" />
      <PageTitle
        title="제안서 만들기"
        desc="팔릴지 확인을 마친 제품으로 바이어에게 보낼 제안서(한국어·일본어)를 만들어요. 답장에 따라 다시 제안할 수도 있어요."
        actions={
          <Link href="/proposals/new" className={pillPrimary}>
            + 제안서 만들기
          </Link>
        }
      />
      <Suspense fallback={<LoadingText />}>
        <FollowUps searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function FollowUps({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();

  const sp = await searchParams;
  const productId = typeof sp.productId === "string" && sp.productId ? sp.productId : null;
  const productFilter = productId ? { assessment: { productId } } : {};

  const [needed, history, products, buyers, product] = await Promise.all([
    listOutreaches(orgId, { ...productFilter, followUpStatus: { in: ["NEEDED", "NEEDS_INFO"] } }),
    productId ? listOutreaches(orgId, productFilter) : Promise.resolve([]),
    prisma.product.findMany({ where: { ...productScope(orgId), assessments: { some: {} } }, orderBy: { updatedAt: "desc" }, select: { id: true, name: true } }),
    listBuyers(orgId),
    productId ? prisma.product.findFirst({ where: { id: productId, ...productScope(orgId) }, select: { name: true } }) : null,
  ]);

  return (
    <>
      {product && (
        <p className="flex items-center gap-3 rounded-lg bg-sky-50 p-3 text-sm text-sky-800 dark:bg-sky-950 dark:text-sky-200">
          <b>{product.name}</b> 제품만 보는 중
          <Link href="/proposals" className="text-xs underline">
            전체 보기
          </Link>
        </p>
      )}

      <Card title="제안서 만들기" subtitle="제품을 고르고, 바이어가 있으면 함께 골라요. 다음 화면에서 보내는 사람(우리 회사) 정보를 확인해요.">
        {products.length === 0 ? (
          <p className="text-sm text-zinc-500">
            먼저 <Link href="/market" className="underline">팔릴지 확인</Link>을 마친 제품이 있어야 해요.
          </p>
        ) : (
          // JS 없이 동작하는 GET 폼 → 제안 작성 화면으로 프리필 진입
          <form action="/proposals/new" className="flex flex-wrap items-end gap-3">
            <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm">
              <span className="font-semibold">제품</span>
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
              <span className="font-semibold">보낼 바이어 (없으면 비워 두세요)</span>
              <select name="buyerId" defaultValue="" className={inputCls}>
                <option value="">{buyers.length ? "나중에 고르기 (제안서만 만들기)" : "아직 연결된 바이어가 없어요 (제안서만 만들기)"}</option>
                {buyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.companyName}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              제안서 만들기 →
            </button>
          </form>
        )}
      </Card>

      <Card title={`다시 제안할 곳 (${needed.length})`}>
        {needed.length === 0 ? (
          <p className="text-sm text-zinc-500">
            지금은 다시 제안할 곳이 없어요. 바이어 답장에 따라 홈의 &lsquo;보낸 제안 현황&rsquo;에서 상태를 바꾸면 여기에 모여요.
          </p>
        ) : (
          <OutreachSummaryTable rows={needed.map(toOutreachRow)} showFilters={false} />
        )}
      </Card>

      {productId && (
        <Card title={`이 제품으로 보낸 제안 전체 (${history.length})`}>
          <OutreachSummaryTable rows={history.map(toOutreachRow)} showProduct={false} />
        </Card>
      )}
    </>
  );
}
