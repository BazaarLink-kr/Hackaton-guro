import { CATEGORY_OPTIONS, type AssessmentInput, type KeywordType } from "@/lib/domain/types";
import type { TargetGender } from "@/lib/domain/target";
import { inferKeywordType } from "@/lib/domain/keyword-type";
import { splitIngredients, type CertKey, type EnvKey, type IngredientRow, type TestRow } from "@/lib/domain/catalog";

// ───────── 폼 상태: 모든 입력을 문자열로 보관하고 제출/미리보기 시 변환 ─────────

export type KeywordRow = {
  rowId: string;
  keyword: string;
  type: KeywordType;
  monthlyVolume: string;
  yoyChangePct: string;
  source: string;
  checkedAt: string;
  yahooWebHits: string;
  yahooShoppingHits: string;
  yahooCheckedAt: string;
  /** 화면에서 더는 지정하지 않음 (자동 추천만). 저장 스키마 호환용으로 항상 false */
  appealFlag: boolean;
  /** true면 유형을 제품 정보로 자동 판정 (판정 불가 시 type 유지). 상세에서 직접 고르면 false */
  typeAuto: boolean;
};

export type FormState = {
  productId: string | null;
  product: {
    name: string;
    nameJa: string;
    brand: string;
    category: string;
    keyFunctions: string;
    keyIngredients: string;
    targetAge: string;
    /** "" = 미선택 */
    targetGender: "" | TargetGender;
    targetNeeds: string;
    storyOrigin: string;
    storyOriginJa: string;
    storyPoint: string;
    storyPointJa: string;
    storyUsage: string;
    storyUsageJa: string;
    volume: string;
    positioning: string;
    ingredients: IngredientRow[];
    tests: TestRow[];
    certifications: CertKey[];
    environments: EnvKey[];
  };
  korea: {
    oliveYoungRank: string;
    rankCategory: string;
    reviewCount: string;
    rating: string;
    monthlySales: string;
    salesHistoryNote: string;
  };
  keywords: KeywordRow[];
  japan: { trendNote: string; buyerMeritNote: string; newsLine: string; newsSource: string; newsDate: string };
  sender: { company: string; name: string; title: string; email: string; phone: string; website: string };
};

export const newRow = (type: KeywordType = "INGREDIENT"): KeywordRow => ({
  rowId: crypto.randomUUID(),
  keyword: "",
  type,
  monthlyVolume: "",
  yoyChangePct: "",
  source: "",
  checkedAt: "",
  yahooWebHits: "",
  yahooShoppingHits: "",
  yahooCheckedAt: "",
  appealFlag: false,
  typeAuto: true,
});

/** 저장·점수에 쓰는 유형: 자동이면 제품 정보로 판정, 판정 불가면 행의 기본 유형 */
export function effectiveKeywordType(row: KeywordRow, product: FormState["product"]): { type: KeywordType; inferred: boolean } {
  if (!row.typeAuto) return { type: row.type, inferred: false };
  const t = inferKeywordType(row.keyword, product);
  return t ? { type: t, inferred: true } : { type: row.type, inferred: false };
}

/** 사용자 기기 기준 오늘 (YYYY-MM-DD) — 검색량을 입력한 날을 조회일로 기록 */
export function todayLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const s = (v: string | number | null | undefined) => (v === null || v === undefined ? "" : String(v));

/** 저장된 입력값(재평가) 또는 기본값으로 초기 폼 상태 생성 */
/** 제품 입력값만 (제품등록 화면). 키워드 행을 만들지 않으므로 프리렌더에서도 안전 */
export function toProductState(p: Partial<AssessmentInput["product"]> | null | undefined): FormState["product"] {
  return {
    name: s(p?.name),
    nameJa: s(p?.nameJa),
    brand: s(p?.brand),
    // 이전 형식(한국어 세부 분류) 값은 선택지에 없으므로 비워 다시 고르게 한다
    category: CATEGORY_OPTIONS.some((c) => c.value === p?.category) ? s(p?.category) : "",
    keyFunctions: s(p?.keyFunctions),
    keyIngredients: s(p?.keyIngredients),
    targetAge: s(p?.targetAge),
    targetGender: p?.targetGender ?? "",
    targetNeeds: s(p?.targetNeeds),
    storyOrigin: s(p?.storyOrigin),
    storyOriginJa: s(p?.storyOriginJa),
    storyPoint: s(p?.storyPoint),
    storyPointJa: s(p?.storyPointJa),
    storyUsage: s(p?.storyUsage),
    storyUsageJa: s(p?.storyUsageJa),
    volume: s(p?.volume),
    positioning: s(p?.positioning),
    // 성분 표가 빈 기존 제품은 '주요 성분' 글을 나눠 행으로 미리 채운다
    ingredients: p?.ingredients?.length ? p.ingredients.map((r) => ({ ...r })) : splitIngredients(s(p?.keyIngredients)),
    tests: (p?.tests ?? []).map((r) => ({ ...r })),
    certifications: [...(p?.certifications ?? [])],
    environments: [...(p?.environments ?? [])],
  };
}

export function toFormState(init: Partial<AssessmentInput> | null): FormState {
  const p = init?.product;
  const k = init?.korea;
  return {
    productId: init?.productId ?? null,
    product: toProductState(init?.product),
    korea: {
      oliveYoungRank: s(k?.oliveYoungRank),
      rankCategory: s(k?.rankCategory),
      reviewCount: s(k?.reviewCount),
      rating: s(k?.rating),
      monthlySales: s(k?.monthlySales),
      salesHistoryNote: s(k?.salesHistoryNote),
    },
    keywords: init?.keywords?.length
      ? init.keywords.map((r) => ({
          rowId: crypto.randomUUID(),
          keyword: r.keyword,
          type: r.type,
          monthlyVolume: s(r.monthlyVolume),
          yoyChangePct: s(r.yoyChangePct),
          source: s(r.source),
          checkedAt: s(r.checkedAt),
          yahooWebHits: s(r.yahooWebHits),
          yahooShoppingHits: s(r.yahooShoppingHits),
          yahooCheckedAt: s(r.yahooCheckedAt),
          // 직접 지정 기능을 없앴으므로 예전 지정값은 버리고 자동 추천을 따른다
          appealFlag: false,
          // 저장된 유형이 자동 판정과 같으면 자동으로 두고, 다르면 사람이 고른 값으로 보존
          typeAuto: p ? inferKeywordType(r.keyword, p) === r.type : false,
        }))
      : [newRow("PRODUCT_NAME"), newRow("INGREDIENT"), newRow("FUNCTION")],
    japan: {
      trendNote: s(init?.japan?.trendNote),
      buyerMeritNote: s(init?.japan?.buyerMeritNote),
      newsLine: s(init?.japan?.newsLine),
      newsSource: s(init?.japan?.newsSource),
      newsDate: s(init?.japan?.newsDate),
    },
    sender: {
      company: s(init?.sender?.company),
      name: s(init?.sender?.name),
      title: s(init?.sender?.title),
      email: s(init?.sender?.email),
      phone: s(init?.sender?.phone),
      website: s(init?.sender?.website),
    },
  };
}

