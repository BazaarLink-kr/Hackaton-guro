import { describe, expect, it } from "vitest";
import { scoreGrade } from "./scoring";
import { scoreCategoryLabel } from "./plain-labels";

describe("쉬운 말 표시", () => {
  it("점수 등급은 다음에 할 일을 쉬운 말로", () => {
    expect(scoreGrade(70).label).toBe("바로 제안해도 좋아요");
    expect(scoreGrade(40).label).toBe("조금 더 채우면 좋아요");
    expect(scoreGrade(39).label).toBe("근거를 더 모아 봐요");
  });

  it("점수 항목 이름은 key로 바꿔 보여 준다 (예전에 저장된 결과도 같은 이름)", () => {
    expect(scoreCategoryLabel("korea", "한국 내 실적")).toBe("한국에서 팔린 정도");
    expect(scoreCategoryLabel("japanSearch", "일본 검색 수요")).toBe("일본에서 찾아보는 정도");
    expect(scoreCategoryLabel("fit", "화제성·타겟 적합도")).toBe("일본 화제·맞는 고객");
    expect(scoreCategoryLabel("completeness", "데이터 완성도")).toBe("얼마나 채웠나");
    expect(scoreCategoryLabel("unknown", "그대로")).toBe("그대로");
  });
});
