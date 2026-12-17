import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProductForm } from "@/components/product-form";
import { SheetLinkPanel } from "@/components/product-form/sheet-link-panel";
import { StageSteps } from "@/components/stage-steps";
import { DbNotice, LoadingText, PageTitle } from "@/components/ui";
import { getProduct, toProductInput } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { readImages, sheetUrl } from "@/lib/domain/catalog";
import { toProductState } from "@/lib/form-state";
import { isDatabaseConfigured } from "@/lib/prisma";
import { requestOrigin } from "@/lib/request-origin";

type Props = PageProps<"/products/[id]/edit">;

export default function EditProductPage({ params, searchParams }: Props) {
  return (
    <>
      <StageSteps stage="product" current="register" />
      <PageTitle title="제품 정보 수정" />
      <Suspense fallback={<LoadingText />}>
        <Loader params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Loader({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
  const { id } = await params;
  const { images: imagesState } = await searchParams;
  const p = await getProduct(orgId, id);
  if (!p) notFound();
  return (
    <div className="flex flex-col gap-6">
      {imagesState === "failed" && (
        <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          제품은 저장했지만 이미지 일부를 올리지 못했습니다. 아래 「제품 이미지」에서 다시 올려 주세요.
        </p>
      )}
      <SheetLinkPanel productId={p.id} url={p.sheetToken ? sheetUrl(await requestOrigin(), p.sheetToken) : null} />
      <ProductForm productId={p.id} initial={toProductState(toProductInput(p))} images={readImages(p.images)} />
    </div>
  );
}
