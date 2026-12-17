import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProductForm } from "@/components/product-form";
import { StageSteps } from "@/components/stage-steps";
import { DbNotice, LoadingText, PageTitle } from "@/components/ui";
import { getProduct, toProductInput } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { toProductState } from "@/lib/form-state";
import { isDatabaseConfigured } from "@/lib/prisma";

type Props = PageProps<"/products/[id]/edit">;

export default function EditProductPage({ params }: Props) {
  return (
    <>
      <StageSteps stage="product" current="register" />
      <PageTitle title="제품 정보 수정" />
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
  const { id } = await params;
  const p = await getProduct(orgId, id);
  if (!p) notFound();
  return <ProductForm productId={p.id} initial={toProductState(toProductInput(p))} />;
}
