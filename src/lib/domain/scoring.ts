import { aggregateKeywords } from "./keywords";
import type { AssessmentInput } from "./types";
import { targetLabel } from "./target";

/**
 * 규칙 기반 수요 스코어링 설정 (총 100점).
 * 수요·검증 지표(한국 실적 + 일본 검색 수요)에 75%를 배정.
 * 가중치 조정은 이 객체만 수정하면 된다.
 */
export const SCORING_CONFIG = {
  korea: {
    max: 40,
    rank: [
      { maxRank: 10, points: 15 },
      { maxRank: 30, points: 10 },
      { maxRank: 100, points: 5 },
      { maxRank: Infinity, points: 2 },
    ],
    reviews: { max: 12, fullAt: 10_000 }, // log10 스케일, 10,000건에서 만점
    rating: [
      { min: 4.7, points: 8 },
      { min: 4.5, points: 6 },
      { min: 4.0, points: 3 },
      { min: 0, points: 1 },
    ],
    sales: {
      max: 5,
      historyNote: 2,
      monthly: [
        { min: 10_000, points: 3 },
        { min: 1_000, points: 2 },
        { min: 1, points: 1 },
      ],
    },
  },
  japanSearch: {
    max: 35,
    volume: { max: 20, fullAt: 100_000 }, // log10 스케일, 월 10만회에서 만점
    yoy: [
      { min: 50, points: 10 },
      { min: 20, points: 7 },
      { min: 0, points: 4 },
      { min: -Infinity, points: 1 },
    ],
    coverage: { 1: 1, 2: 3, 3: 5 } as Record<number, number>,
  },
  fit: {
    max: 15,
    targetAge: 3,
    targetNeeds: 3,
    trendNote: 4,
    ingredientKeyword: 3,
    functionKeyword: 2,
  },
  completeness: { max: 10 },
} as const;

export type ScoreCategoryKey = "korea" | "japanSearch" | "fit" | "completeness";

export type ScoreCategory = {
  key: ScoreCategoryKey;
  label: string;
  score: number;
  max: number;
  reasons: string[];
};

export type ScoreResult = {
  total: number;
  breakdown: ScoreCategory[];
  /** 보완이 필요한 (미입력) 근거 항목 */
  missing: string[];
};

const nf = new Intl.NumberFormat("ko-KR");

function logScore(value: number, fullAt: number, max: number) {
  if (value <= 0) return 0;
  return Math.min(max, Math.round((max * Math.log10(value)) / Math.log10(fullAt)));
}

function tier<T extends { points: number }>(tiers: readonly T[], match: (t: T) => boolean) {
  return tiers.find(match)?.points ?? 0;
}

export function scoreAssessment(input: AssessmentInput): ScoreResult {
  const C = SCORING_CONFIG;
  const missing: string[] = [];
  const { korea, product, japan } = input;
  const kw = aggregateKeywords(input.keywords);

  // ── 1. 한국 실적 ──
  const k: ScoreCategory = { key: "korea", label: "한국 내 실적", score: 0, max: C.korea.max, reasons: [] };

  if (korea.oliveYoungRank !== null && korea.oliveYoungRank > 0) {
    const p = tier(C.korea.rank, (t) => korea.oliveYoungRank! <= t.maxRank);
    k.score += p;
    k.reasons.push(
      `올리브영 ${korea.rankCategory ? `${korea.rankCategory} ` : ""}${korea.oliveYoungRank}위 → ${p}점`,
    );
  } else missing.push("올리브영 랭킹");

  if (korea.reviewCount !== null) {
    const p = logScore(korea.reviewCount, C.korea.reviews.fullAt, C.korea.reviews.max);
    k.score += p;
    k.reasons.push(`리뷰 ${nf.format(korea.reviewCount)}건 → ${p}점`);
  } else missing.push("리뷰 수");

  if (korea.rating !== null) {
    const p = tier(C.korea.rating, (t) => korea.rating! >= t.min);
    k.score += p;
    k.reasons.push(`평점 ${korea.rating} → ${p}점`);
  } else missing.push("평점");

  if (korea.monthlySales !== null || korea.salesHistoryNote) {
    let p = 0;
    if (korea.monthlySales !== null) {
      const mp = tier(C.korea.sales.monthly, (t) => korea.monthlySales! >= t.min);
      p += mp;
      k.reasons.push(`월 판매량 ${nf.format(korea.monthlySales)}개 → ${mp}점`);
    }
    if (korea.salesHistoryNote) {
      p += C.korea.sales.historyNote;
      k.reasons.push(`주요 판매 이력 기재 → ${C.korea.sales.historyNote}점`);
    }
    k.score += Math.min(p, C.korea.sales.max);
  } else missing.push("판매량 또는 판매 이력");

  // ── 2. 일본 검색 수요 ──
  const j: ScoreCategory = {
    key: "japanSearch",
    label: "일본 검색 수요",
    score: 0,
    max: C.japanSearch.max,
    reasons: [],
  };

  if (kw.withVolume > 0) {
    const p = logScore(kw.totalVolume, C.japanSearch.volume.fullAt, C.japanSearch.volume.max);
    j.score += p;
    j.reasons.push(`키워드 ${kw.withVolume}개 조회수 합계 ${nf.format(kw.totalVolume)}회 → ${p}점`);

    const cp = C.japanSearch.coverage[kw.typesCovered] ?? 0;
    j.score += cp;
    j.reasons.push(`검색 근거 유형 ${kw.typesCovered}/3 (제품명·성분·기능) → ${cp}점`);
  } else missing.push("일본 조회수 (키워드별)");

  if (kw.avgYoy !== null) {
    const p = tier(C.japanSearch.yoy, (t) => kw.avgYoy! >= t.min);
    j.score += p;
    j.reasons.push(`전년 대비 평균 ${kw.avgYoy > 0 ? "+" : ""}${kw.avgYoy}% → ${p}점`);
  } else missing.push("조회수 전년 대비 증감률");

  // ── 3. 화제성·타겟 적합도 ──
  const f: ScoreCategory = { key: "fit", label: "화제성·타겟 적합도", score: 0, max: C.fit.max, reasons: [] };

  if (product.targetAge) {
    f.score += C.fit.targetAge;
    f.reasons.push(`타겟 연령대 명시 (${targetLabel(product.targetAge, product.targetGender, "ko")}) → ${C.fit.targetAge}점`);
  } else missing.push("타겟 연령대");

  if (product.targetNeeds) {
    f.score += C.fit.targetNeeds;
    f.reasons.push(`타겟 니즈 명시 → ${C.fit.targetNeeds}점`);
  } else missing.push("타겟 니즈");

  if (japan.trendNote) {
    f.score += C.fit.trendNote;
    f.reasons.push(`일본 내 화제성 근거 기재 → ${C.fit.trendNote}점`);
  } else missing.push("일본 내 화제성 메모");

  if (kw.byType.INGREDIENT.withVolume > 0) {
    f.score += C.fit.ingredientKeyword;
    f.reasons.push(`성분 키워드 검색 수요 확인 → ${C.fit.ingredientKeyword}점`);
  }
  if (kw.byType.FUNCTION.withVolume > 0) {
    f.score += C.fit.functionKeyword;
    f.reasons.push(`기능 키워드 검색 수요 확인 → ${C.fit.functionKeyword}점`);
  }

  // ── 4. 데이터 완성도 ──
  const evidence: [string, boolean][] = [
    ["올리브영 랭킹", korea.oliveYoungRank !== null],
    ["리뷰 수", korea.reviewCount !== null],
    ["평점", korea.rating !== null],
    ["판매량/이력", korea.monthlySales !== null || !!korea.salesHistoryNote],
    ["일본 조회수", kw.withVolume > 0],
    ["증감률", kw.avgYoy !== null],
    ["타겟 연령대", !!product.targetAge],
    ["타겟 니즈", !!product.targetNeeds],
    ["화제성 메모", !!japan.trendNote],
    ["바이어 메리트", !!japan.buyerMeritNote],
  ];
  const filled = evidence.filter(([, ok]) => ok).length;
  const cs = Math.round((C.completeness.max * filled) / evidence.length);
  const c: ScoreCategory = {
    key: "completeness",
    label: "데이터 완성도",
    score: cs,
    max: C.completeness.max,
    reasons: [`근거 항목 ${filled}/${evidence.length}개 입력 → ${cs}점`],
  };
  if (!japan.buyerMeritNote) missing.push("바이어 취급 메리트 메모");

  const breakdown = [k, j, f, c].map((cat) => ({ ...cat, score: Math.min(cat.score, cat.max) }));
  return {
    total: breakdown.reduce((sum, cat) => sum + cat.score, 0),
    breakdown,
    missing,
  };
}

export function scoreGrade(total: number): { label: string; tone: "high" | "mid" | "low" } {
  if (total >= 70) return { label: "바로 제안해도 좋아요", tone: "high" };
  if (total >= 40) return { label: "조금 더 채우면 좋아요", tone: "mid" };
  return { label: "근거를 더 모아 봐요", tone: "low" };
}
