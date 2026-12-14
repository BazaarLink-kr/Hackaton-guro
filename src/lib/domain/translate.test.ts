import { describe, expect, it } from "vitest";
import { applyNameGlossary, googleTranslateApiUrl, papagoPageUrl, parseGoogleTranslate, splitBrand } from "./translate";

describe("parseGoogleTranslate", () => {
  it("번역문 조각을 이어 붙인다", () => {
    const json = [[["シカ鎮静セラム", "시카 진정 세럼", null, null, 3]], null, "ko"];
    expect(parseGoogleTranslate(json)).toBe("シカ鎮静セラム");
    const multi = [
      [
        ["前半。", "앞.", null],
        ["後半", "뒤", null],
      ],
      null,
      "ko",
    ];
    expect(parseGoogleTranslate(multi)).toBe("前半。後半");
  });

  it("형식이 다르거나 비어 있으면 null", () => {
    expect(parseGoogleTranslate(null)).toBeNull();
    expect(parseGoogleTranslate({ error: 1 })).toBeNull();
    expect(parseGoogleTranslate([[["", "x"]]])).toBeNull();
  });

  it("URL 인코딩", () => {
    expect(googleTranslateApiUrl("세럼 A&B")).toContain("sl=ko&tl=ja&dt=t&q=%EC%84%B8%EB%9F%BC%20A%26B");
    expect(papagoPageUrl("세럼")).toBe("https://papago.naver.com/?sk=ko&tk=ja&st=%EC%84%B8%EB%9F%BC");
  });
});

describe("제품명 번역 보정", () => {
  it("오역이 잦은 용어·브랜드를 번역 전에 일본어로 바꾼다", () => {
    expect(applyNameGlossary("벨모나 퓨어 비타씨13 밸런스 앰플")).toBe("벨모나 퓨어 ビタC13 밸런스 앰플");
    expect(applyNameGlossary("아누아 어성초 77 수딩 토너")).toBe("アヌア ドクダミ 77 スージング 토너");
    expect(applyNameGlossary("라운드랩 1025 독도 토너")).toBe("ラウンドラボ 1025 독도 토너");
    // 브랜드 스토리 문장에도 쓰인다: "병풀"이 "びん"으로 오역되는 문제
    expect(applyNameGlossary("병풀 추출물 중심의 처방")).toBe("ツボクサ 추출물 중심의 처방");
  });

  it("제품명이 한국어 브랜드로 시작할 때만 브랜드/나머지로 나눈다", () => {
    expect(splitBrand("벨모나 퓨어 앰플", "벨모나")).toEqual(["벨모나", "퓨어 앰플"]);
    expect(splitBrand("벨모나 퓨어 앰플", "BELLMONA")).toBeNull();
    expect(splitBrand("퓨어 앰플", "벨모나")).toBeNull();
    expect(splitBrand("벨모나", "벨모나")).toBeNull();
    expect(splitBrand("벨모나 퓨어 앰플", "")).toBeNull();
  });
});
