import { z } from "zod";
import { TARGET_GENDERS } from "./target";
import { STORY_ITEMS, STORY_MAX } from "./brand-story";
import { CERT_KEYS, ENV_KEYS, ingredientRowsSchema, keysSchema, testRowsSchema } from "./catalog";

export const KEYWORD_TYPES = ["PRODUCT_NAME", "INGREDIENT", "FUNCTION"] as const;
export type KeywordType = (typeof KEYWORD_TYPES)[number];

export const KEYWORD_TYPE_LABEL: Record<KeywordType, { ko: string; ja: string }> = {
  PRODUCT_NAME: { ko: "제품명", ja: "製品名" },
  INGREDIENT: { ko: "성분", ja: "成分" },
  FUNCTION: { ko: "기능", ja: "機能" },
};

/**
 * 제품 카테고리 (spec: skincare, cleansing, derma_functional, mask_special, makeup, other).
 * 제안서 첫 줄의 매대·타겟 접점 문장은 이 값으로 분기한다 (proposal-ja.ts).
 */
export const CATEGORY_OPTIONS = [
  { value: "skincare", ko: "스킨케어", ja: "スキンケア" },
  { value: "cleansing", ko: "클렌징", ja: "クレンジング" },
  { value: "derma_functional", ko: "더마·기능성", ja: "ダーマ・機能性" },
  { value: "mask_special", ko: "마스크·스페셜케어", ja: "マスク・スペシャルケア" },
  { value: "makeup", ko: "메이크업", ja: "メイクアップ" },
  { value: "other", ko: "기타", ja: "その他" },
] as const;
export type Category = (typeof CATEGORY_OPTIONS)[number]["value"];

const findCategory = (category: string) => CATEGORY_OPTIONS.find((c) => c.value === category);
/** 알 수 없는 값(이전 데이터 등)은 원문 그대로 표시 */
export const categoryKo = (category: string): string => findCategory(category)?.ko ?? category;
export const categoryJa = (category: string): string => findCategory(category)?.ja ?? category;
export const toCategory = (category: string): Category => findCategory(category)?.value ?? "other";

/** 제안서 초안 상태 (SENT는 제안 기록을 '발송 완료'로 바꾸면 자동 지정) */
export const DRAFT_STATUSES = ["DRAFT", "READY", "SENT", "ARCHIVED"] as const;
export type DraftStatus = (typeof DRAFT_STATUSES)[number];
export const DRAFT_STATUS_LABEL: Record<DraftStatus, string> = {
  DRAFT: "작성 중",
  READY: "발송 준비",
  SENT: "발송됨",
  ARCHIVED: "보관",
};

// ───────── 공통 필드 ─────────
// 빈 문자열은 null로 정규화 → "미입력"과 "0"을 구분해 누락 처리에 사용
const text = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

const int = (max = 1_000_000_000) =>
  z
    .number()
    .int()
    .min(0)
    .max(max)
    .nullish()
    .transform((v) => v ?? null);

export const keywordSchema = z.object({
  keyword: z.string().trim().max(200),
  type: z.enum(KEYWORD_TYPES),
  monthlyVolume: int(),
  yoyChangePct: z
    .number()
    .min(-100)
    .max(100_000)
    .nullish()
    .transform((v) => v ?? null),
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
  /** 바이어 어필용 핵심 키워드로 직접 지정 (최대 3개, keywords.ts selectAppealKeywords) */
  appealFlag: z
    .boolean()
    .nullish()
    .transform((v) => v ?? false),
});

export const senderSchema = z.object({
  company: text(200),
  name: text(100),
  title: text(100),
  email: text(200),
  phone: text(50),
  website: text(300),
});

/** 브랜드 스토리 한 줄 (선택). 길이 초과는 항목 이름과 함께 안내 */
const storyLine = (label: string, lang: "ko" | "ja") =>
  z
    .string()
    .trim()
    .max(STORY_MAX[lang], `브랜드 스토리 ${label}${lang === "ja" ? "(일본어)" : ""}은(는) ${STORY_MAX[lang]}자 이내로 입력하세요.`)
    .nullish()
    .transform((v) => (v ? v : null));
const [origin, point, usage] = STORY_ITEMS.map((i) => i.label);

/** 제품 마스터 (제품등록 화면). 필수 여부는 `validateProduct()`로 검사 */
export const productSchema = z.object({
  name: z.string().trim().max(200),
  nameJa: text(200),
  brand: text(200),
  category: z.string().trim().max(100),
  keyFunctions: z.string().trim().max(2000),
  keyIngredients: z.string().trim().max(2000),
  targetAge: text(100),
  targetGender: z.preprocess((v) => (v === "" ? null : v), z.enum(TARGET_GENDERS).nullish()).transform((v) => v ?? null),
  targetNeeds: text(1000),
  storyOrigin: storyLine(origin, "ko"),
  storyOriginJa: storyLine(origin, "ja"),
  storyPoint: storyLine(point, "ko"),
  storyPointJa: storyLine(point, "ja"),
  storyUsage: storyLine(usage, "ko"),
  storyUsageJa: storyLine(usage, "ja"),
  // 카탈로그 항목 (모두 선택, 기존 제품은 비어 있음)
  volume: text(50),
  positioning: text(300),
  ingredients: ingredientRowsSchema,
  tests: testRowsSchema,
  certifications: keysSchema(CERT_KEYS),
  environments: keysSchema(ENV_KEYS),
});
export type ProductFormInput = z.input<typeof productSchema>;
export type ProductInput = z.output<typeof productSchema>;

/**
 * 입력 스키마. 실시간 미리보기에서도 쓰기 위해 필수 여부는 여기서 강제하지 않고
 * `validateRequired()`로 별도 검사한다.
 */
export const assessmentSchema = z.object({
  productId: z
    .string()
    .nullish()
    .transform((v) => v ?? null),
  product: productSchema,
  korea: z.object({
    oliveYoungRank: int(100_000),
    rankCategory: text(200),
    reviewCount: int(),
    rating: z
      .number()
      .min(0)
      .max(5)
      .nullish()
      .transform((v) => v ?? null),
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
    // 수요 발생 뉴스 한 줄 (선택). 비우면 제안서에서 줄 생략
    newsLine: text(300),
    newsSource: text(200),
    newsDate: text(50),
  }),
  sender: senderSchema,
});

export type AssessmentFormInput = z.input<typeof assessmentSchema>;
export type AssessmentInput = z.output<typeof assessmentSchema>;
export type KeywordInput = z.output<typeof keywordSchema>;
export type SenderInfo = z.output<typeof senderSchema>;

/** 저장 전 필수 항목 검사. 반환값은 사용자에게 보여줄 오류 메시지 목록 */
export function validateRequired(input: AssessmentInput): string[] {
  return validateProduct(input.product);
}

/** 제품 마스터 필수 항목 검사 */
export function validateProduct(p: ProductInput): string[] {
  const errors: string[] = [];
  if (!p.name) errors.push("제품명을 입력하세요.");
  if (!p.category) errors.push("카테고리를 선택하세요.");
  if (!p.keyFunctions) errors.push("핵심 기능을 입력하세요.");
  // 성분 표 또는 (기존 제품의) 주요 성분 글 중 하나
  if (!p.ingredients.length && !p.keyIngredients) errors.push("성분을 1개 이상 입력하세요.");
  return errors;
}
