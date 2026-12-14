import { describe, expect, it } from "vitest";
import { STORY_MAX, cleanStoryLine, storyClaimWarnings, storyLines } from "./brand-story";

describe("cleanStoryLine", () => {
  it("removes exclamation marks, decorative symbols and emoji", () => {
    expect(cleanStoryLine("민감 피부를 위해 만들었어요!!! ★✨")).toBe("민감 피부를 위해 만들었어요");
    expect(cleanStoryLine("敏感肌のために開発しました！♥")).toBe("敏感肌のために開発しました");
  });
  it("collapses repeated ? and ~ and whitespace, joins lines", () => {
    expect(cleanStoryLine("왜 만들었을까??  바로~~ 이것\n때문")).toBe("왜 만들었을까? 바로~ 이것 때문");
  });
  it("drops a leading bullet the user typed", () => {
    expect(cleanStoryLine("- 병풀 추출물 70%")).toBe("병풀 추출물 70%");
    expect(cleanStoryLine("・ CICA配合")).toBe("CICA配合");
    expect(cleanStoryLine("• 데일리 진정")).toBe("데일리 진정");
  });
  it("keeps ordinary punctuation used in product copy", () => {
    expect(cleanStoryLine("CICA(병풀)·판테놀, 약산성 pH 5.5")).toBe("CICA(병풀)·판테놀, 약산성 pH 5.5");
  });
  it("returns empty for blank or symbol-only input", () => {
    expect(cleanStoryLine("   ")).toBe("");
    expect(cleanStoryLine("!!★")).toBe("");
    expect(cleanStoryLine(null)).toBe("");
  });
});

describe("storyLines", () => {
  const p = {
    storyOrigin: "피부과 상담 고객의 요청으로 개발",
    storyOriginJa: "皮膚科の相談で寄せられた声から開発",
    storyPoint: "병풀 추출물 중심의 저자극 처방",
    storyPointJa: null,
    storyUsage: null,
    storyUsageJa: "朝晩のスキンケアの最初に",
  };
  it("ja prefers the Japanese text and falls back to Korean per item, in ①②③ order", () => {
    expect(storyLines(p, "ja")).toEqual(["皮膚科の相談で寄せられた声から開発", "병풀 추출물 중심의 저자극 처방", "朝晩のスキンケアの最初に"]);
  });
  it("ko prefers the Korean text and falls back to Japanese, keeping the same line count", () => {
    expect(storyLines(p, "ko")).toEqual(["피부과 상담 고객의 요청으로 개발", "병풀 추출물 중심의 저자극 처방", "朝晩のスキンケアの最初に"]);
  });
  it("skips empty items and cleans each line", () => {
    expect(storyLines({ storyOrigin: "  ", storyPoint: "진정 성분!!", storyUsage: undefined }, "ko")).toEqual(["진정 성분"]);
    expect(storyLines({}, "ja")).toEqual([]);
  });
});

describe("storyClaimWarnings", () => {
  it("flags unverified-claim words so the user checks evidence", () => {
    expect(storyClaimWarnings("2023 뷰티 어워드 수상, 임상 테스트 완료")).toEqual(["수상", "임상"]);
    expect(storyClaimWarnings("판매 1위 · 보습력 30% 향상")).toEqual(["1위", "%"]);
    expect(storyClaimWarnings("世界初の特許成分、No.1")).toEqual(["特許", "No.1", "初"]);
  });
  it("is quiet for plain background copy", () => {
    expect(storyClaimWarnings("민감 피부인 창업자가 직접 쓰려고 만든 크림")).toEqual([]);
  });
});

describe("STORY_MAX", () => {
  it("keeps each line short (Korean 60, Japanese 80)", () => {
    expect(STORY_MAX).toEqual({ ko: 60, ja: 80 });
  });
});
