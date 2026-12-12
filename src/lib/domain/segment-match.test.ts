import { describe, expect, it } from "vitest";
import { matchBuyersForProduct, type MatchBuyer } from "./segment-match";

const buyer = (id: string, priority: "A" | "B" | "C", categoryPreference: string | null, targetFitNote: string | null = null): MatchBuyer => ({
  id,
  companyName: id,
  email: null,
  segment: { name: `seg-${id}`, priority, categoryPreference, targetFitNote },
});

describe("matchBuyersForProduct", () => {
  const product = { category: "derma_functional" as const, hasKoreaRecord: true, hasTrendSignal: false };

  it("카테고리 선호가 맞으면 우선순위가 낮아도 앞선다", () => {
    const r = matchBuyersForProduct(product, [buyer("a", "A", "트렌드 제품"), buyer("b", "B", "성분·기능성, 가성비")]);
    expect(r.map((m) => m.buyerId)).toEqual(["b", "a"]);
    expect(r[0].reasons).toContain("카테고리 선호 일치");
  });

  it("근거가 있을 때만 근거 중시 세그먼트 가점", () => {
    const b = [buyer("ec", "A", "리뷰·랭킹 강한 제품")];
    expect(matchBuyersForProduct(product, b)[0].reasons).toContain("한국 실적 중시 세그먼트");
    expect(matchBuyersForProduct({ ...product, hasKoreaRecord: false }, b)[0].reasons).not.toContain("한국 실적 중시 세그먼트");
  });

  it("타겟 적합도 메모도 매칭에 쓰인다", () => {
    const r = matchBuyersForProduct(product, [buyer("x", "C", null, "더마 브랜드 확대 중")]);
    expect(r[0].reasons).toContain("카테고리 선호 일치");
  });

  it("이미 제안한 바이어는 뒤로", () => {
    const r = matchBuyersForProduct(product, [buyer("a", "A", "기능성"), buyer("c", "C", null)], ["a"]);
    expect(r.map((m) => m.buyerId)).toEqual(["c", "a"]);
    expect(r[1].alreadyProposed).toBe(true);
  });
});
