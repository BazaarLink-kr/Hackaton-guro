import { KEYWORD_TYPES, type KeywordInput, type KeywordType } from "./types";

export type KeywordGroupSummary = {
  count: number;
  /** 검색량이 입력된 키워드 수 */
  withVolume: number;
  totalVolume: number;
  /** 증감률이 입력된 키워드의 평균. 하나도 없으면 null */
  avgYoy: number | null;
};

export type KeywordSummary = KeywordGroupSummary & {
  byType: Record<KeywordType, KeywordGroupSummary>;
  /** 검색량이 1개 이상 입력된 유형 수 (0~3) */
  typesCovered: number;
  sources: string[];
  /** 가장 최근 조회일 (YYYY-MM-DD) */
  latestCheckedAt: string | null;
};

function summarize(rows: KeywordInput[]): KeywordGroupSummary {
  const withVolume = rows.filter((r) => r.monthlyVolume !== null);
  const yoys = rows.map((r) => r.yoyChangePct).filter((v): v is number => v !== null);
  return {
    count: rows.length,
    withVolume: withVolume.length,
    totalVolume: withVolume.reduce((sum, r) => sum + (r.monthlyVolume ?? 0), 0),
    avgYoy: yoys.length ? round1(yoys.reduce((a, b) => a + b, 0) / yoys.length) : null,
  };
}

export function aggregateKeywords(keywords: KeywordInput[]): KeywordSummary {
  const rows = keywords.filter((k) => k.keyword.trim().length > 0);
  const byType = Object.fromEntries(
    KEYWORD_TYPES.map((t) => [t, summarize(rows.filter((r) => r.type === t))]),
  ) as Record<KeywordType, KeywordGroupSummary>;

  const dates = rows.map((r) => r.checkedAt).filter((d): d is string => !!d);

  return {
    ...summarize(rows),
    byType,
    typesCovered: KEYWORD_TYPES.filter((t) => byType[t].withVolume > 0).length,
    sources: [...new Set(rows.map((r) => r.source).filter((s): s is string => !!s))],
    latestCheckedAt: dates.length ? dates.sort().at(-1)! : null,
  };
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}
