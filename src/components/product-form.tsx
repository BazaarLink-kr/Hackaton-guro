"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import { createProduct, updateProduct } from "@/app/(app)/products/actions";
import { uploadProductImage } from "@/app/(app)/products/image-actions";
import { ProductUrlImport } from "@/components/product-url-import";
import { NameJaField } from "@/components/name-ja-field";
import { TargetFields } from "@/components/target-fields";
import { BrandStoryFields } from "@/components/brand-story-fields";
import { inputCls } from "@/components/input-styles";
import { Area, ErrorList, Field, Grid, primaryBtnCls } from "@/components/form-parts";
import { Block, ChipSet, IngredientRows, TestRows } from "@/components/product-form/catalog-parts";
import { ProductImages, imageFormData, type PendingImage } from "@/components/product-form/product-images";
import { CATEGORY_OPTIONS } from "@/lib/domain/types";
import { CERTIFICATIONS, ENVIRONMENTS, splitIngredients, type ProductImage } from "@/lib/domain/catalog";
import type { FormState } from "@/lib/form-state";

type ProductState = FormState["product"];
type TextKey = { [K in keyof ProductState]: ProductState[K] extends string ? K : never }[keyof ProductState];

const OUTLINE = [
  { id: "basic", label: "대표 정보" },
  { id: "images", label: "제품 사진" },
  { id: "functions", label: "핵심 기능" },
  { id: "ingredients", label: "성분·효능" },
  { id: "evidence", label: "시험·인증" },
  { id: "target", label: "누구에게 맞나요" },
  { id: "story", label: "브랜드 스토리" },
] as const;

/**
 * 1단계 ① 제품등록 / 제품 정보 수정 (B안: 카탈로그 한 쪽 순서).
 * 입력한 항목이 제안서 본문과 바이어용 제품 시트에 그대로 들어간다.
 */
export function ProductForm({
  initial,
  productId = null,
  images = [],
}: {
  initial: ProductState;
  productId?: string | null;
  images?: ProductImage[];
}) {
  const [product, setProduct] = useState(initial);
  const [pending, setPending] = useState<PendingImage[]>([]);
  const [imageCount, setImageCount] = useState(images.length);
  const [errors, setErrors] = useState<string[]>([]);
  const readOnly = useReadOnly();
  const [saving, startTransition] = useTransition();
  const router = useRouter();
  const set = (key: TextKey) => (value: string) => setProduct((p) => ({ ...p, [key]: value }));
  const patch = (values: Partial<ProductState>) => setProduct((p) => ({ ...p, ...values }));

  const filled: Record<(typeof OUTLINE)[number]["id"], boolean> = {
    basic: Boolean(product.name.trim() && product.category),
    images: (productId ? imageCount : pending.length) > 0,
    functions: Boolean(product.keyFunctions.trim()),
    ingredients: product.ingredients.some((r) => r.name.trim()),
    evidence: product.tests.some((t) => t.item.trim()) || product.certifications.length > 0,
    target: Boolean(product.targetAge || product.targetGender || product.targetNeeds.trim() || product.environments.length),
    story: Boolean(product.storyOrigin || product.storyPoint || product.storyUsage),
  };

  function submit() {
    setErrors([]);
    startTransition(async () => {
      if (productId) {
        // 성공 시 서버에서 redirect → 여기로 돌아오지 않음
        const res = await updateProduct(productId, product);
        if (res && !res.ok) setErrors(res.errors);
        return;
      }
      const res = await createProduct(product).catch(() => null);
      if (!res) return setErrors(["저장 중 연결이 끊겼습니다. 제품 목록에서 저장되었는지 확인한 뒤 다시 시도하세요."]);
      if (!res.ok) return setErrors(res.errors);
      // 고른 이미지는 제품 저장 직후 차례로 올린다. 하나라도 실패(네트워크 끊김 등 포함)하면
      // 제품은 이미 저장됐으므로 다시 등록하지 않도록 수정 화면으로 보내 이미지만 다시 올리게 한다
      for (const img of pending) {
        const up = await uploadProductImage(res.id, imageFormData(img)).catch(() => null);
        if (!up?.ok) return router.push(`/products/${res.id}/edit?images=failed`);
      }
      router.push(`/market/${res.id}`);
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_220px]">
      <form
        className="flex min-w-0 flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Block id="basic" no={1} title="대표 정보" desc="* 표시는 꼭 넣어야 해요. 제품 페이지 주소(URL)를 넣으면 자동으로 채워 줘요. 채워진 내용은 확인하고 고치면 돼요.">
          <ProductUrlImport
            onApply={({ keyIngredients, ...values }) =>
              setProduct((p) => ({
                ...p,
                ...values,
                // 불러온 '주요 성분'은 성분 표가 비어 있을 때만 행으로 채운다
                ...(keyIngredients && !p.ingredients.some((r) => r.name.trim()) ? { ingredients: splitIngredients(keyIngredients) } : {}),
              }))
            }
          />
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
            <Field label="용량" value={product.volume} onChange={set("volume")} hint="예: 30ml, 50g, 70매" />
            <Field label="한 줄 소개" value={product.positioning} onChange={set("positioning")} hint="제품 시트에서 제품 이름 아래에 크게 보여요. 일본어로 쓰면 더 좋아요." />
          </Grid>
        </Block>

        <Block id="images" no={2} title="제품 사진" desc="첫 번째 사진이 대표 사진이 돼요. 3장까지 올릴 수 있고, 크기는 자동으로 줄여 줘요.">
          {productId ? (
            <ProductImages productId={productId} initial={images} onCount={setImageCount} readOnly={readOnly} />
          ) : (
            <ProductImages productId={null} pending={pending} onPending={setPending} readOnly={readOnly} />
          )}
        </Block>

        <Block id="functions" no={3} title="핵심 기능" desc="제품이 무엇에 좋은지 한 줄에 하나씩 적어요.">
          <Area label="핵심 기능 *" value={product.keyFunctions} onChange={set("keyFunctions")} hint="일본어 제안서에 그대로 들어가요. 일본어로 쓰면 더 좋아요." />
        </Block>

        <Block id="ingredients" no={4} title="성분·효능 *" desc="바이어가 가장 먼저 보는 부분이에요. 성분마다 함량과 효과를 적어요. 효과는 일본어로 쓰면 더 좋아요.">
          <IngredientRows rows={product.ingredients} onChange={(ingredients) => patch({ ingredients })} />
        </Block>

        <Block id="evidence" no={5} title="시험·인증 (선택)" desc="증명할 자료가 있는 것만 적어 주세요. 제안서와 제품 시트에 그대로 들어가요.">
          <TestRows rows={product.tests} onChange={(tests) => patch({ tests })} />
          <div className="flex flex-col gap-2 text-sm">
            <span className="font-medium">받은 인증·입점한 곳</span>
            <ChipSet options={CERTIFICATIONS} value={product.certifications} onChange={(certifications) => patch({ certifications })} />
          </div>
        </Block>

        <Block id="target" no={6} title="누구에게 맞나요? (고객·사용 환경)" desc="어떤 고객에게 맞는지 적으면 팔릴 가능성 점수가 올라가요.">
          <Grid>
            <TargetFields age={product.targetAge} gender={product.targetGender} onAge={set("targetAge")} onGender={set("targetGender")} />
            <Field label="고객의 고민" value={product.targetNeeds} onChange={set("targetNeeds")} hint="예: 肌荒れ・ゆらぎ肌ケア" />
          </Grid>
          <div className="flex flex-col gap-2 text-sm">
            <span className="font-medium">사용 환경</span>
            <ChipSet options={ENVIRONMENTS} value={product.environments} onChange={(environments) => patch({ environments })} />
          </div>
        </Block>

        <Block
          id="story"
          no={7}
          title="브랜드 스토리 (선택)"
          desc="제안서 맨 아래에 한 줄씩 들어가요. 왜 만들었는지, 왜 이 성분을 골랐는지처럼 사실만 짧게 적어 주세요. 느낌표나 꾸밈 기호는 자동으로 빠져요."
        >
          <BrandStoryFields values={product} onChange={(key, value) => set(key)(value)} />
        </Block>

        <ErrorList errors={errors} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={saving || readOnly} title={readOnly ? READ_ONLY_TITLE : undefined} className={primaryBtnCls}>
            {saving ? "저장 중..." : productId ? "제품 정보 저장" : "등록하고 팔릴지 확인하기 →"}
          </button>
          <ReadOnlyHint />
        {productId && <span className="text-xs text-zinc-500">이미 만든 결과와 제안서는 그대로예요. 다음에 확인할 때부터 바뀐 정보가 들어가요.</span>}
        </div>
      </form>

      <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
        <p className="mb-3 text-xs font-semibold tracking-wide text-zinc-500">입력 항목</p>
        <ol className="flex flex-col gap-1">
          {OUTLINE.map((o, i) => (
            <li key={o.id}>
              <a href={`#${o.id}`} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900">
                <span
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                    filled[o.id] ? "bg-emerald-500 text-white" : "border border-zinc-300 text-zinc-400 dark:border-zinc-700"
                  }`}
                >
                  {filled[o.id] ? <Check className="size-3" strokeWidth={3} aria-label="입력됨" /> : i + 1}
                </span>
                <span className="flex-1">{o.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
