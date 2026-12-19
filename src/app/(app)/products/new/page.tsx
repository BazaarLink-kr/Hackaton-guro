import { ProductForm } from "@/components/product-form";
import { StageSteps } from "@/components/stage-steps";
import { DbNotice, PageTitle } from "@/components/ui";
import { toProductState } from "@/lib/form-state";
import { isDatabaseConfigured } from "@/lib/prisma";

export default function NewProductPage() {
  return (
    <>
      <StageSteps stage="product" current="register" />
      <PageTitle title="제품 등록" desc="제품 정보를 넣어 주세요. 등록하면 바로 팔릴지 확인 화면으로 넘어가요." />
      {!isDatabaseConfigured && <DbNotice />}
      <ProductForm initial={toProductState(null)} />
    </>
  );
}
