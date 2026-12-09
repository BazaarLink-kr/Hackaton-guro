import { z } from "zod";

export const KEYWORD_TYPES = ["PRODUCT_NAME", "INGREDIENT", "FUNCTION"] as const;
export type KeywordType = (typeof KEYWORD_TYPES)[number];

export const KEYWORD_TYPE_LABEL: Record<KeywordType, { ko: string; ja: string }> = {
  PRODUCT_NAME: { ko: "제품명", ja: "製品名" },
  INGREDIENT: { ko: "성분", ja: "成分" },
  FUNCTION: { ko: "기능", ja: "機能" },
};

/** 카테고리 선택지 (일본어 초안에서 ja 라벨로 치환) */
export const CATEGORY_OPTIONS = [
  { ko: "토너", ja: "化粧水" },
  { ko: "세럼/에센스", ja: "美容液" },
  { ko: "앰플", ja: "アンプル" },
  { ko: "로션/에멀전", ja: "乳液" },
  { ko: "크림", ja: "クリーム" },
  { ko: "선케어", ja: "日焼け止め" },
  { ko: "마스크팩", ja: "シートマスク" },
  { ko: "클렌징", ja: "クレンジング" },
  { ko: "기타", ja: "その他" },
] as const;

export function categoryJa(category: string): string {
  return CATEGORY_OPTIONS.find((c) => c.ko === category)?.ja ?? category;
}

// ───────── 공통 필드 ─────────
// 빈 문자열은 null로 정규화 → "미입력"과 "0"을 구분해 누락 처리에 사용
const text = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

const int = (max = 1_000_000_000) => z.number().int().min(0).max(max).nullish().transform((v) => v ?? null);

export const keywordSchema = z.object({
  keyword: z.string().trim().max(200),
  type: z.enum(KEYWORD_TYPES),
  monthlyVolume: int(),
  yoyChangePct: z.number().min(-100).max(100_000).nullish().transform((v) => v ?? null),
  source: text(200),
  checkedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullish()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
  yahooWebHits: int(Number.MAX_SAFE_INTEGER),
  yahooShoppingHits: int(Number.MAX_SAFE_INTEGER),
  yahooCheckedAt: z.iso
    .datetime()
    .nullish()
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
});

export const senderSchema = z.object({
  company: text(200),
  name: text(100),
  title: text(100),
  email: text(200),
  phone: text(50),
  website: text(300),
});

/**
 * 입력 스키마. 실시간 미리보기에서도 쓰기 위해 필수 여부는 여기서 강제하지 않고
 * `validateRequired()`로 별도 검사한다.
 */
export const assessmentSchema = z.object({
  productId: z.string().nullish().transform((v) => v ?? null),
  product: z.object({
    name: z.string().trim().max(200),
    nameJa: text(200),
    brand: text(200),
    category: z.string().trim().max(100),
    keyFunctions: z.string().trim().max(2000),
    keyIngredients: z.string().trim().max(2000),
    targetAge: text(100),
    targetNeeds: text(1000),
  }),
  korea: z.object({
    oliveYoungRank: int(100_000),
    rankCategory: text(200),
    reviewCount: int(),
    rating: z.number().min(0).max(5).nullish().transform((v) => v ?? null),
    monthlySales: int(),
    salesHistoryNote: text(),
  }),
  // 키워드 텍스트가 빈 행은 무시
  keywords: z
    .array(keywordSchema)
    .max(50)
    .transform((rows) => rows.filter((r) => r.keyword.length > 0)),
  japan: z.object({
    trendNote: text(),
    buyerMeritNote: text(),
  }),
  sender: senderSchema,
});

export type AssessmentFormInput = z.input<typeof assessmentSchema>;
export type AssessmentInput = z.output<typeof assessmentSchema>;
export type KeywordInput = z.output<typeof keywordSchema>;
export type SenderInfo = z.output<typeof senderSchema>;

/** 저장 전 필수 항목 검사. 반환값은 사용자에게 보여줄 오류 메시지 목록 */
export function validateRequired(input: AssessmentInput): string[] {
  const errors: string[] = [];
  if (!input.product.name) errors.push("제품명을 입력하세요.");
  if (!input.product.category) errors.push("카테고리를 선택하세요.");
  if (!input.product.keyFunctions) errors.push("핵심 기능을 입력하세요.");
  if (!input.product.keyIngredients) errors.push("주요 성분을 입력하세요.");
  return errors;
}
