/**
 * 사후 데이터 검증 — "어떤 세그먼트 × 어떤 수요 근거가 반응·검토·재발주로 이어졌는가".
 * 근거는 평가 스냅샷(DemandAssessment는 생성 후 수정되지 않음)에서 제안서 템플릿과 같은 조건으로 판정한다:
 * 해당 데이터가 있으면 제안서에 그 섹션이 들어간다.
 */
import { deriveOutreachStage, type OutreachStage, type StageInput } from "./outreach";

export type Evidence = { korea: boolean; keywords: boolean; news: boolean };

export type EvidenceSource = {
  oliveYoungRank: number | null;
  reviewCount: number | null;
  rating: number | null;
  monthlySales: number | null;
  salesHistoryNote: string | null;
  newsLine: string | null;
  /** 제안서에 노출된 핵심 키워드 수 (selectAppealKeywords 결과) */
  appealKeywordCount: number;
};

export function detectEvidence(a: EvidenceSource): Evidence {
  return {
    korea:
      a.oliveYoungRank !== null || a.reviewCount !== null || a.rating !== null || a.monthlySales !== null || !!a.salesHistoryNote,
    keywords: a.appealKeywordCount > 0,
    news: !!a.newsLine,
  };
}

export function evidenceLabel(e: Evidence): string {
  const parts = [e.korea && "한국 실적", e.keywords && "검색 키워드", e.news && "뉴스 한 줄"].filter(Boolean);
  return parts.length ? parts.join(" + ") : "근거 없음";
}

export function scoreBand(score: number): string {
  return score >= 70 ? "70점 이상" : score >= 50 ? "50~69점" : "50점 미만";
}

export type InsightRow = StageInput & {
  channelType: string;
  priority: string;
  evidence: Evidence;
  score: number;
  quoteCount: number;
  orderCount: number;
  /** 같은 바이어×제품 발주가 2건 이상 (재발주 발생) */
  reordered: boolean;
};

export type Funnel = {
  key: string;
  /** 발송 기록된 제안 수 (분모) */
  sent: number;
  replied: number;
  /** 관심 + 샘플·자료 요청 */
  positive: number;
  sample: number;
  declined: number;
  quoted: number;
  ordered: number;
  reordered: number;
};

const REPLIED: OutreachStage[] = ["REPLIED_UNCLASSIFIED", "REPLIED_INTERESTED", "SAMPLE_REQUESTED", "DECLINED"];

/** 발송된 제안만 분모로, 그룹별 반응·견적·발주·재발주 건수 */
export function aggregateFunnel(rows: InsightRow[], groupOf: (r: InsightRow) => string): Funnel[] {
  const map = new Map<string, Funnel>();
  for (const r of rows) {
    if (r.sendStatus !== "SENT") continue;
    const key = groupOf(r);
    const f = map.get(key) ?? { key, sent: 0, replied: 0, positive: 0, sample: 0, declined: 0, quoted: 0, ordered: 0, reordered: 0 };
    const stage = deriveOutreachStage(r);
    f.sent += 1;
    if (REPLIED.includes(stage)) f.replied += 1;
    if (stage === "REPLIED_INTERESTED" || stage === "SAMPLE_REQUESTED") f.positive += 1;
    if (stage === "SAMPLE_REQUESTED") f.sample += 1;
    if (stage === "DECLINED") f.declined += 1;
    if (r.quoteCount > 0) f.quoted += 1;
    if (r.orderCount > 0) f.ordered += 1;
    if (r.reordered) f.reordered += 1;
    map.set(key, f);
  }
  return [...map.values()].sort((a, b) => b.sent - a.sent || a.key.localeCompare(b.key));
}

/** 이 건수 미만이면 비율 비교에 '표본 부족' 표시 */
export const MIN_SAMPLE = 5;

/** 비율(%) — 분모 0이면 null */
export const rate = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : null);
