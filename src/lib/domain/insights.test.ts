import { describe, expect, it } from "vitest";
import { aggregateFunnel, detectEvidence, evidenceLabel, rate, scoreBand, type InsightRow } from "./insights";

describe("detectEvidence", () => {
  const none = {
    oliveYoungRank: null,
    reviewCount: null,
    rating: null,
    monthlySales: null,
    salesHistoryNote: null,
    newsLine: null,
    appealKeywordCount: 0,
  };
  it("제안서 템플릿과 같은 조건", () => {
    expect(detectEvidence(none)).toEqual({ korea: false, keywords: false, news: false });
    expect(detectEvidence({ ...none, reviewCount: 120, appealKeywordCount: 2, newsLine: "x" })).toEqual({ korea: true, keywords: true, news: true });
    expect(detectEvidence({ ...none, salesHistoryNote: "메가세일 1위" }).korea).toBe(true);
  });
  it("라벨", () => {
    expect(evidenceLabel({ korea: true, keywords: false, news: true })).toBe("한국 실적 + 뉴스 한 줄");
    expect(evidenceLabel({ korea: false, keywords: false, news: false })).toBe("근거 없음");
  });
});

describe("aggregateFunnel", () => {
  const row = (extra: Partial<InsightRow>): InsightRow => ({
    sendStatus: "SENT",
    replyStatus: "UNKNOWN",
    responseType: null,
    channelType: "WHOLESALER",
    priority: "A",
    evidence: { korea: true, keywords: true, news: false },
    score: 70,
    quoteCount: 0,
    orderCount: 0,
    reordered: false,
    ...extra,
  });

  it("발송된 제안만 분모, 단계별 건수", () => {
    const f = aggregateFunnel(
      [
        row({ replyStatus: "REPLIED", responseType: "SAMPLE_REQUESTED", quoteCount: 1, orderCount: 2, reordered: true }),
        row({ replyStatus: "REPLIED", responseType: "DECLINED" }),
        row({ replyStatus: "REPLIED" }),
        row({ replyStatus: "NO_REPLY" }),
        row({ sendStatus: "DRAFT_READY", responseType: "INTERESTED" }),
        row({ channelType: "EC_PLATFORM", replyStatus: "REPLIED", responseType: "INTERESTED" }),
      ],
      (r) => r.channelType,
    );
    expect(f).toEqual([
      { key: "WHOLESALER", sent: 4, replied: 3, positive: 1, sample: 1, declined: 1, quoted: 1, ordered: 1, reordered: 1 },
      { key: "EC_PLATFORM", sent: 1, replied: 1, positive: 1, sample: 0, declined: 0, quoted: 0, ordered: 0, reordered: 0 },
    ]);
  });
});

describe("rate / scoreBand", () => {
  it("분모 0이면 null, 소수 1자리", () => {
    expect(rate(1, 0)).toBeNull();
    expect(rate(1, 3)).toBe(33.3);
    expect(scoreBand(70)).toBe("70점 이상");
    expect(scoreBand(49)).toBe("50점 미만");
  });
});
