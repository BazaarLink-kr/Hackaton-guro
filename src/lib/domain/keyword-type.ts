import type { KeywordType } from "./types";

/**
 * 일본 검색 키워드의 유형(제품명·성분·기능)을 제품 정보로 자동 판정.
 * 우선순위: 제품명·브랜드 > 성분 > 기능. 근거가 없으면 null (추측하지 않음 — 화면에서 직접 고르게 함).
 */

// 일본 검색에서 자주 쓰는 성분·기능 표현 (제품 입력값에 없어도 판정할 수 있도록)
const INGREDIENT_TERMS = [
  "シカ", "cica", "ツボクサ", "マデカッソシド", "ビタミンc", "ビタミン", "アスコルビン酸", "ナイアシンアミド", "ヒアルロン酸",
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

export function inferKeywordType(keyword: string, product: KeywordTypeProduct): KeywordType | null {
  const k = norm(keyword);
  if (!k) return null;
  const has = (terms: string[]) => terms.some((t) => k.includes(t));

  // 제품명: 키워드가 제품명 토큰(3자 이상) 전체나 브랜드를 포함할 때만 ("シカ 美容液"이 "シカ鎮静セラム"으로 오판되지 않게)
  const nameTokens = [...tokens(product.nameJa, 3), ...tokens(product.name, 3)];
  const brand = tokens(product.brand, 2);
  if (has(nameTokens) || has(brand)) return "PRODUCT_NAME";
  if (has([...tokens(product.keyIngredients, 2), ...INGREDIENT_TERMS])) return "INGREDIENT";
  if (has([...tokens(product.keyFunctions, 2), ...FUNCTION_TERMS])) return "FUNCTION";
  return null;
}
