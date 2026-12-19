import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { MarketForm } from "@/components/market-form";
import { StageSteps } from "@/components/stage-steps";
import { DbNotice, LoadingText } from "@/components/ui";
import { getAssessment, getProduct, latestAssessmentId, toInput, toProductInput } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { toFormState, toProductState } from "@/lib/form-state";
import { categoryKo } from "@/lib/domain/types";
import { targetLabel } from "@/lib/domain/target";
import { isDatabaseConfigured } from "@/lib/prisma";

type Props = PageProps<"/market/[productId]">;

export default function MarketInputPage({ params }: Props) {
  return (
    <>
      <StageSteps stage="product" current="market" />
      <Suspense fallback={<LoadingText />}>
        <Loader params={params} />
      </Suspense>
    </>
  );
}

async function Loader({ params }: Pick<Props, "params">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
  const { productId } = await params;
  const product = await getProduct(orgId, productId);
  if (!product) notFound();

  // 직전 평가가 있으면 그 입력값으로 프리필 (재검증)
  const latestId = await latestAssessmentId(orgId, productId);
  const latest = latestId ? await getAssessment(orgId, latestId) : null;
  const state = toFormState(latest ? toInput(latest) : { product: toProductInput(product) });

  return (
    <>
      <div>
        <h1 className="text-[28px] font-bold tracking-tight">팔릴지 확인{latest && <span className="ml-2 text-base font-normal text-zinc-500">{latest.version + 1}번째 확인</span>}</h1>
        <p className="text-sm text-zinc-500">아는 숫자만 넣어 주세요. 모르는 칸은 비워 두면 돼요. 넣는 대로 점수가 바로 바뀌어요.</p>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-zinc-200 bg-panel p-4 text-sm dark:border-zinc-800">
        <div className="min-w-0">
          <p className="text-xs text-zinc-500">확인할 제품</p>
          <p className="font-semibold">
            {product.name}
            {product.nameJa && <span className="ml-2 font-normal text-zinc-500">{product.nameJa}</span>}
          </p>
          <p className="text-xs text-zinc-500">
            {[
              product.brand,
              categoryKo(product.category),
              product.targetAge || product.targetGender ? targetLabel(product.targetAge, product.targetGender, "ko") : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            기능: {product.keyFunctions} / 성분: {product.keyIngredients}
          </p>
        </div>
        <Link
          href={`/products/${product.id}/edit`}
          className="shrink-0 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          제품 정보 수정
        </Link>
      </div>

      <MarketForm
        productId={product.id}
        product={toProductState(toProductInput(product))}
        initial={{ korea: state.korea, keywords: state.keywords, japan: state.japan }}
        hasPrevious={!!latest}
      />
    </>
  );
}
