import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ProposalForm } from "@/components/proposal-form";
import { StageSteps } from "@/components/stage-steps";
import { DbNotice, LoadingText } from "@/components/ui";
import { getOutreach, inheritedSender, listBuyers, listProductsWithLatest } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/prisma";

type Props = PageProps<"/proposals/new">;

const param = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : null);

/**
 * 진입 경로:
 * - (없음)        제품·바이어를 직접 선택
 * - ?productId=   해당 제품 선택된 상태
 * - ?buyerId=     해당 바이어 선택된 상태 (바이어 등록·매칭에서 진입)
 * - ?parentId=    신규 제안 — 원 제안의 제품·바이어로 고정하고 체인으로 연결
 */
export default function NewProposalPage({ searchParams }: Props) {
  return (
    <>
      <StageSteps stage="product" current="proposal" />
      <Suspense fallback={<LoadingText />}>
        <Loader searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Loader({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
  const sp = await searchParams;
  const parent = param(sp.parentId) ? await getOutreach(orgId, param(sp.parentId)!) : null;
  const productId = parent?.assessment.productId ?? param(sp.productId);
  const buyerId = parent?.buyerId ?? param(sp.buyerId) ?? "";

  const [items, buyers, sender] = await Promise.all([listProductsWithLatest(orgId), listBuyers(orgId), inheritedSender(orgId, productId)]);
  const products = items
    .filter((i) => i.latest)
    .map((i) => ({ productId: i.product.id, assessmentId: i.latest!.id, name: i.product.name, version: i.latest!.version, score: i.latest!.score }));
  const selected = products.find((p) => p.productId === productId);
  const unverified = productId && !selected ? items.find((i) => i.product.id === productId) : null;

  const title = parent ? "다시 제안하기" : "제안서 만들기";
  return (
    <>
      <div>
        <h1 className="text-[28px] font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-zinc-500">
          팔릴지 확인 결과로 제안서(한국어·일본어)를 만들어요. 만든 뒤 결과 화면에서 문장을 고칠 수 있고, 메일을 보낸 뒤에는 보냈다고 적어 두면 돼요.
        </p>
      </div>
      {parent && (
        <div className="rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm text-violet-900 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-200">
          <p className="font-medium">다시 제안할 바이어: {parent.buyer.companyName}</p>
          <p className="text-xs">지난 제안: {parent.subject}</p>
          <p className="mt-1 text-xs">저장하면 이 바이어에게 보낼 새 제안이 만들어지고, 지난 제안은 &lsquo;다시 제안 완료&rsquo;로 바뀌어요.</p>
        </div>
      )}
      {unverified && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          &lsquo;{unverified.product.name}&rsquo;은 아직 팔릴지 확인을 하지 않았어요.{" "}
          <Link href={`/market/${unverified.product.id}`} className="underline">
            먼저 확인하기 →
          </Link>
        </p>
      )}
      {products.length === 0 ? (
        <p className="rounded-2xl border border-zinc-200 bg-panel p-8 text-center text-sm text-zinc-500 dark:border-zinc-800">
          팔릴지 확인을 마친 제품이 아직 없어요.{" "}
          <Link href="/market" className="underline">
            팔릴지 확인
          </Link>
          부터 해 보세요.
        </p>
      ) : (
        <ProposalForm
          products={products}
          buyers={buyers.map((b) => ({ id: b.id, label: b.companyName }))}
          initialAssessmentId={selected?.assessmentId ?? ""}
          initialBuyerId={buyerId}
          parentOutreachId={parent?.id ?? null}
          sender={{
            company: sender.company ?? "",
            name: sender.name ?? "",
            title: sender.title ?? "",
            email: sender.email ?? "",
            phone: sender.phone ?? "",
            website: sender.website ?? "",
          }}
        />
      )}
    </>
  );
}
