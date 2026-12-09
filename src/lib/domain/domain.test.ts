import { describe, expect, it } from "vitest";
import { aggregateKeywords } from "./keywords";
import { buyerSchema, computeKpi } from "./outreach";
import { findHangulLines, generateJa } from "./proposal-ja";
import { generateKo } from "./proposal-ko";
import { scoreAssessment } from "./scoring";
import { assessmentSchema, validateRequired, type AssessmentFormInput } from "./types";

const empty: AssessmentFormInput = {
  product: { name: "", category: "", keyFunctions: "", keyIngredients: "" },
  korea: {},
  keywords: [],
  japan: {},
  sender: {},
};

const full: AssessmentFormInput = {
  product: {
    name: "테스트 세럼",
    nameJa: "テストセラム",
    brand: "TEST",
    category: "세럼/에센스",
    keyFunctions: "保湿、鎮静",
    keyIngredients: "CICA、ヒアルロン酸",
    targetAge: "20〜30代女性",
    targetNeeds: "肌荒れケア",
  },
  korea: {
    oliveYoungRank: 5,
    rankCategory: "스킨케어",
    reviewCount: 10_000,
    rating: 4.8,
    monthlySales: 20_000,
    salesHistoryNote: "2024 올영 어워즈 수상",
  },
  keywords: [
    { keyword: "テストセラム", type: "PRODUCT_NAME", monthlyVolume: 50_000, yoyChangePct: 60 },
    { keyword: "シカ 美容液", type: "INGREDIENT", monthlyVolume: 40_000, yoyChangePct: 50, source: "Google Keyword Planner", checkedAt: "2026-12-01" },
    { keyword: "鎮静 美容液", type: "FUNCTION", monthlyVolume: 10_000, yoyChangePct: 40 },
    { keyword: "", type: "FUNCTION", monthlyVolume: 999 }, // 빈 행 → 무시
  ],
  japan: { trendNote: "SNSで話題", buyerMeritNote: "初回ロット小ロット対応可" },
  sender: { company: "테스트상사", name: "홍길동", email: "a@example.com" },
};

const parse = (v: AssessmentFormInput) => assessmentSchema.parse(v);

describe("assessmentSchema", () => {
  it("빈 문자열을 null로 정규화하고 빈 키워드 행을 제거한다", () => {
    const r = parse({ ...full, product: { ...full.product, brand: "  " } });
    expect(r.product.brand).toBeNull();
    expect(r.keywords).toHaveLength(3);
  });

  it("필수 항목 누락을 검출한다", () => {
    expect(validateRequired(parse(empty))).toHaveLength(4);
    expect(validateRequired(parse(full))).toEqual([]);
  });
});

describe("aggregateKeywords", () => {
  it("유형별 합계·평균 증감률·커버리지를 계산한다", () => {
    const s = aggregateKeywords(parse(full).keywords);
    expect(s.totalVolume).toBe(100_000);
    expect(s.avgYoy).toBe(50);
    expect(s.typesCovered).toBe(3);
    expect(s.byType.INGREDIENT.totalVolume).toBe(40_000);
    expect(s.sources).toEqual(["Google Keyword Planner"]);
    expect(s.latestCheckedAt).toBe("2026-12-01");
  });

  it("검색량이 없는 키워드는 합계에서 제외한다", () => {
    const s = aggregateKeywords([
      { keyword: "a", type: "INGREDIENT", monthlyVolume: null, yoyChangePct: null, source: null, checkedAt: null, yahooWebHits: null, yahooShoppingHits: null, yahooCheckedAt: null },
    ]);
    expect(s).toMatchObject({ count: 1, withVolume: 0, totalVolume: 0, avgYoy: null, typesCovered: 0 });
  });
});

describe("scoreAssessment", () => {
  it("빈 입력은 0점이고 모든 근거가 누락으로 표시된다", () => {
    const r = scoreAssessment(parse(empty));
    expect(r.total).toBe(0);
    expect(r.missing).toContain("올리브영 랭킹");
    expect(r.missing).toContain("일본 검색량 (키워드별)");
    expect(r.missing).toContain("바이어 취급 메리트 메모");
  });

  it("모든 근거가 최상위면 100점", () => {
    const r = scoreAssessment(parse(full));
    expect(r.missing).toEqual([]);
    expect(r.total).toBe(100);
    for (const c of r.breakdown) expect(c.score).toBe(c.max);
  });

  it("랭킹 구간 경계값", () => {
    const rank = (n: number) =>
      scoreAssessment(parse({ ...empty, korea: { oliveYoungRank: n } })).breakdown[0].score;
    expect(rank(10)).toBe(15);
    expect(rank(11)).toBe(10);
    expect(rank(30)).toBe(10);
    expect(rank(100)).toBe(5);
    expect(rank(101)).toBe(2);
  });

  it("카테고리 점수는 상한을 넘지 않는다", () => {
    const r = scoreAssessment(parse({ ...full, korea: { ...full.korea, reviewCount: 10_000_000 } }));
    expect(r.breakdown[0].score).toBeLessThanOrEqual(40);
    expect(r.total).toBeLessThanOrEqual(100);
  });
});

describe("proposal templates", () => {
  it("일본어: 미입력 섹션은 생략하고 발신자는 플레이스홀더로 표시", () => {
    const { subject, body } = generateJa(parse({ ...empty, product: { ...full.product } }));
    expect(subject).toContain("テストセラム");
    expect(body).not.toContain("韓国での販売実績");
    expect(body).not.toContain("日本での検索需要");
    expect(body).toContain("【会社名】");
    expect(body).not.toMatch(/undefined|null|NaN/);
  });

  it("일본어: 입력된 수치를 포함한다", () => {
    const { body } = generateJa(parse(full));
    expect(body).toContain("合計 約100,000回");
    expect(body).toContain("10,000件");
    expect(body).toContain("美容液"); // 카테고리 일본어 치환
    expect(body).not.toContain("【会社名】");
  });

  it("한국어: 일본어 메일의 번역본 — 줄 구성이 같고 스코어 등 메일에 없는 내용은 없다", () => {
    for (const raw of [full, { ...empty, product: { ...full.product } }]) {
      const input = parse(raw);
      const ja = generateJa(input).body.split("\n");
      const ko = generateKo(input).body.split("\n");
      expect(ko.length).toBe(ja.length);
      expect(ko.join("\n")).not.toMatch(/스코어|보완 필요|undefined|null|NaN/);
    }
    const ko = generateKo(parse(full));
    expect(ko.subject).toContain("【제안】");
    expect(ko.body).toContain("리뷰 수: 10,000건");
    expect(ko.body).toContain("관련 키워드 월간 검색 수: 합계 약 100,000회");
  });

  it("Yahoo 검색 결과 수는 월간 검색수가 아니라 검색 결과 건수로 표기", () => {
    const input = parse({
      ...full,
      keywords: [
        { keyword: "ナイアシンアミド", type: "INGREDIENT", monthlyVolume: 167, source: "Yahoo 검색", checkedAt: "2026-12-09" },
      ],
    });
    const ja = generateJa(input).body;
    expect(ja).toContain("Yahoo! JAPAN検索結果件数：合計 約167件");
    expect(ja).not.toContain("月間検索数");
    expect(ja).toContain("※出典：Yahoo! JAPAN検索（2026-12-09時点）");
    expect(findHangulLines(ja).some((l) => l.includes("검색"))).toBe(false);
    expect(generateKo(input).body).toContain("Yahoo! JAPAN 검색 결과 수: 합계 약 167건");
  });

  it("일본어 초안의 한글 줄을 찾아낸다", () => {
    const { body } = generateJa(parse(full));
    expect(findHangulLines(body).some((l) => l.includes("올영 어워즈"))).toBe(true);
  });
});

describe("computeKpi", () => {
  it("평가 0건이면 평균 점수는 null (— 표시)", () => {
    expect(computeKpi([], [])).toEqual({
      assessmentCount: 0,
      avgScore: null,
      sentCount: 0,
      repliedCount: 0,
      awaitingCount: 0,
      followUpNeededCount: 0,
    });
  });

  it("발송·회신·신규 제안 건수를 집계한다", () => {
    const k = computeKpi(
      [80, 61],
      [
        { sendStatus: "SENT", replyStatus: "REPLIED", followUpStatus: "DONE" },
        { sendStatus: "SENT", replyStatus: "NO_REPLY", followUpStatus: "NEEDED" },
        { sendStatus: "SENT", replyStatus: "UNKNOWN", followUpStatus: null },
        { sendStatus: "DRAFT_READY", replyStatus: "UNKNOWN", followUpStatus: "NEEDED" },
      ],
    );
    expect(k).toMatchObject({ avgScore: 71, sentCount: 3, repliedCount: 1, awaitingCount: 2, followUpNeededCount: 2 });
  });
});

describe("buyerSchema", () => {
  it("필수값·이메일 형식을 검사하고 빈 값은 null", () => {
    expect(buyerSchema.safeParse({ companyName: "", segmentId: "" }).success).toBe(false);
    expect(buyerSchema.safeParse({ companyName: "A", segmentId: "s", email: "bad" }).success).toBe(false);
    const ok = buyerSchema.parse({ companyName: " A社 ", segmentId: "s", email: "", region: "" });
    expect(ok).toMatchObject({ companyName: "A社", email: null, region: null });
  });
});
