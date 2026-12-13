import { CATEGORY_OPTIONS, type AssessmentInput, type KeywordType } from "@/lib/domain/types";
import type { TargetGender } from "@/lib/domain/target";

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
  appealFlag: boolean;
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
});

const s = (v: string | number | null | undefined) => (v === null || v === undefined ? "" : String(v));

/** 저장된 입력값(재평가) 또는 기본값으로 초기 폼 상태 생성 */
export function toFormState(init: Partial<AssessmentInput> | null): FormState {
  const p = init?.product;
  const k = init?.korea;
  return {
    productId: init?.productId ?? null,
    product: {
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
    },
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
          appealFlag: r.appealFlag ?? false,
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

