"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { READ_ONLY_TITLE, useReadOnly } from "@/components/read-only";
import { createProduct, updateProduct } from "@/app/(app)/products/actions";
import { ProductUrlImport } from "@/components/product-url-import";
import { NameJaField } from "@/components/name-ja-field";
import { TargetFields } from "@/components/target-fields";
import { BrandStoryFields } from "@/components/brand-story-fields";
import { inputCls } from "@/components/input-styles";
import { Area, ErrorList, Field, Grid, Section, primaryBtnCls } from "@/components/form-parts";
import { CATEGORY_OPTIONS } from "@/lib/domain/types";
import type { FormState } from "@/lib/form-state";

type ProductState = FormState["product"];

/** 1단계 ① 제품등록 / 제품 정보 수정 */
export function ProductForm({ initial, productId = null }: { initial: ProductState; productId?: string | null }) {
  const [product, setProduct] = useState(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const set = (key: keyof ProductState) => (value: string) => setProduct((p) => ({ ...p, [key]: value }));

  function submit() {
    setErrors([]);
    startTransition(async () => {
      if (productId) {
        // 성공 시 서버에서 redirect → 여기로 돌아오지 않음
        const res = await updateProduct(productId, product);
        if (res && !res.ok) setErrors(res.errors);
        return;
      }
      const res = await createProduct(product);
      if (!res.ok) return setErrors(res.errors);
      router.push(`/market/${res.id}`);
    });
  }

  return (
    <form
      className="flex max-w-4xl flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Section title="제품 정보" desc="* 필수 · 제품 페이지 URL로 불러온 뒤 확인·수정할 수 있습니다.">
        <ProductUrlImport onApply={(values) => setProduct((p) => ({ ...p, ...values }))} />
        <Grid>
          <Field label="제품명 *" value={product.name} onChange={set("name")} />
          <NameJaField source={product.name} brand={product.brand} value={product.nameJa} onChange={set("nameJa")} />
          <Field label="브랜드" value={product.brand} onChange={set("brand")} />
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">카테고리 *</span>
            <select className={inputCls} value={product.category} onChange={(e) => set("category")(e.target.value)}>
              <option value="">선택</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.ko} ({c.ja})
                </option>
              ))}
            </select>
          </label>
        </Grid>
        <Grid>
          <Area label="핵심 기능 *" value={product.keyFunctions} onChange={set("keyFunctions")} hint="일본어 제안서에 그대로 들어가므로 일본어 입력 권장" />
          <Area label="주요 성분 *" value={product.keyIngredients} onChange={set("keyIngredients")} hint="예: CICA(ツボクサエキス)、ヒアルロン酸" />
          <TargetFields age={product.targetAge} gender={product.targetGender} onAge={set("targetAge")} onGender={set("targetGender")} />
          <Field label="타겟 니즈" value={product.targetNeeds} onChange={set("targetNeeds")} hint="예: 肌荒れ・ゆらぎ肌ケア" />
        </Grid>
      </Section>

      <Section
        title="브랜드 스토리 (선택)"
        desc="제안서 맨 아래에 항목당 한 줄로 들어갑니다. 장황한 연혁·미사여구 대신 실제 개발 배경·성분 선택 이유·특징만 짧게 적어 주세요. 느낌표·장식 기호는 제안서에서 자동으로 빠집니다."
      >
        <BrandStoryFields values={product} onChange={(key, value) => set(key)(value)} />
      </Section>

      <ErrorList errors={errors} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending || readOnly} title={readOnly ? READ_ONLY_TITLE : undefined} className={primaryBtnCls}>
          {pending ? "저장 중..." : productId ? "제품 정보 저장" : "제품 등록 → 시장성 검증"}
        </button>
        {productId && <span className="text-xs text-zinc-500">이미 만든 평가·초안은 그대로이며, 다음 평가·초안부터 반영됩니다.</span>}
      </div>
    </form>
  );
}
