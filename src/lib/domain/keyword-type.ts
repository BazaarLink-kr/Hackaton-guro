import type { KeywordType } from "./types";
import { applyNameGlossary } from "./translate";

/**
 * 일본 검색 키워드의 유형(제품명·성분·기능)을 제품 정보로 자동 판정.
 * 우선순위: 제품명·브랜드 > 성분 > 기능. 근거가 없으면 null (추측하지 않음 — 화면에서 직접 고르게 함).
 */

// 일본 검색에서 자주 쓰는 성분·기능 표현 (제품 입력값에 없어도 판정할 수 있도록)
const INGREDIENT_TERMS = [
  "シカ", "cica", "ツボクサ", "マデカッソシド", "ビタミンc", "ビタc", "ビタミン", "アスコルビン酸", "ナイアシンアミド", "ヒアルロン酸",
  "セラミド", "パンテノール", "レチノール", "レチナール", "バクチオール", "グルタチオン", "ビサボロール", "ペプチド",
  "コラーゲン", "アゼライン酸", "サリチル酸", "トラネキサム酸", "アルブチン", "スクワラン", "アラントイン", "ドクダミ",
  "ティーツリー", "プロポリス", "ガラクトミセス", "発酵", "乳酸", "aha", "bha", "pha", "pdrn", "egf", "ヘパリン",
];
const FUNCTION_TERMS = [
  "保湿", "乾燥", "鎮静", "美白", "ブライトニング", "トーンアップ", "トーンケア", "くすみ", "シミ", "毛穴", "ニキビ", "肌荒れ",
  "敏感肌", "赤み", "シワ", "ハリ", "弾力", "エイジング", "角質", "ピーリング", "日焼け止め", "uv", "紫外線", "バリア",
  "皮脂", "引き締め", "水分", "保護", "うるおい", "ツヤ",
];

export type KeywordTypeProduct = {
  name?: string | null;
  nameJa?: string | null;
  brand?: string | null;
  keyIngredients?: string | null;
  keyFunctions?: string | null;
};

const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/\s+/g, "");

/** "CICA（ツボクサエキス）、ヒアルロン酸 13%" → ["cica", "ツボクサエキス", "ヒアルロン酸"] */
function tokens(text: string | null | undefined, minLen: number): string[] {
  return (text ?? "")
    .normalize("NFKC")
    .split(/[、,，/・()（）【】\[\]「」\s]+/)
    .map((t) => norm(t.replace(/\d+(?:\.\d+)?\s?%/g, "")))
    .filter((t) => t.length >= minLen);
}

/** 키워드를 공백으로 나눈 단어 (정규화) */
const words = (keyword: string) => keyword.normalize("NFKC").split(/[\s　]+/).map(norm).filter(Boolean);

/**
 * 브랜드로 보는 표기들. 브랜드가 비어 있으면(null) 빈 배열 — 브랜드 판정을 하지 않는다.
 * - 저장된 브랜드 그대로 ("BELLMONA", "벨모나")
 * - 일본 공식 표기가 확인된 브랜드는 사전 변환 ("토리든" → "トリデン")
 * - 일본어 제품명이 "ブランド 製品名"처럼 띄어 써 있으면 첫 단어
 */
function brandForms(product: KeywordTypeProduct): string[] {
  const brand = product.brand?.trim();
  if (!brand) return [];
  const forms = [brand, applyNameGlossary(brand)];
  const ja = (product.nameJa ?? "").normalize("NFKC").replace(/【[^】]*】|\[[^\]]*\]/g, "").trim();
  const first = ja.split(/[\s　]+/);
  if (first.length > 1) forms.push(first[0]);
  return [...new Set(forms.map(norm).filter((f) => f.length >= 2))];
}

export function inferKeywordType(keyword: string, product: KeywordTypeProduct): KeywordType | null {
  const k = norm(keyword);
  if (!k) return null;
  const has = (terms: string[]) => terms.some((t) => k.includes(t));
  const ingredientTerms = [...tokens(product.keyIngredients, 2), ...INGREDIENT_TERMS];
  const functionTerms = [...tokens(product.keyFunctions, 2), ...FUNCTION_TERMS];

  // 제품명: 키워드가 제품명 토큰(3자 이상) 전체를 포함할 때만 ("シカ 美容液"이 "シカ鎮静セラム"으로 오판되지 않게)
  const nameTokens = [...tokens(product.nameJa, 3), ...tokens(product.name, 3)];
  if (has(nameTokens)) return "PRODUCT_NAME";

  // 브랜드 (브랜드가 있을 때만)
  if (product.brand?.trim()) {
    if (has(brandForms(product))) return "PRODUCT_NAME";
    // 일본어 브랜드 표기: 일본어 제품명이 키워드의 한 단어(3자 이상)로 시작하면 그 단어를 브랜드로 본다
    // ("ベルモナ 美容液" ↔ "ベルモナピュアビタC…"). 성분·기능 표현이 든 단어("シカ鎮静")는 제외
    const nameJa = norm((product.nameJa ?? "").replace(/【[^】]*】|\[[^\]]*\]/g, ""));
    const isTerm = (w: string) => [...ingredientTerms, ...functionTerms].some((t) => w.includes(t));
    if (nameJa && words(keyword).some((w) => w.length >= 3 && nameJa.startsWith(w) && !isTerm(w))) return "PRODUCT_NAME";
  }

  if (has(ingredientTerms)) return "INGREDIENT";
  if (has(functionTerms)) return "FUNCTION";
  return null;
}
