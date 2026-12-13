import { ProductForm } from "@/components/product-form";
import { StageSteps } from "@/components/stage-steps";
import { DbNotice, PageTitle } from "@/components/ui";
import { toProductState } from "@/lib/form-state";
import { isDatabaseConfigured } from "@/lib/prisma";

export default function NewProductPage() {
  return (
    <>
      <StageSteps stage="product" current="register" />
      <PageTitle title="제품등록" desc="제품 기본 정보를 입력합니다. 등록하면 바로 시장성 검증 화면으로 이어집니다." />
      {!isDatabaseConfigured && <DbNotice />}
      <ProductForm initial={toProductState(null)} />
    </>
  );
}
