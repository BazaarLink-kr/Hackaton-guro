/**
 * 화면에 보이는 말을 쉬운 말로 (용어 사전: docs/plain-language.md).
 * 점수 항목 이름은 평가 결과(JSON)에도 저장돼 있으므로, 표시할 때 key로 바꿔 예전 결과도 같은 이름으로 보이게 한다.
 */
const SCORE_CATEGORY_LABEL: Record<string, string> = {
  korea: "한국에서 팔린 정도",
  japanSearch: "일본에서 찾아보는 정도",
  fit: "일본 화제·맞는 고객",
  completeness: "얼마나 채웠나",
};

export const scoreCategoryLabel = (key: string, fallback: string): string => SCORE_CATEGORY_LABEL[key] ?? fallback;
