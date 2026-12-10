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

/** 제안서에 노출할 바이어 어필용 핵심 키워드 최대 개수 */
export const APPEAL_MAX = 3;

export type AppealSelection<T> = {
  rows: T[];
  /** manual = 사용자가 직접 지정(appealFlag), auto = 자동 추천 */
  mode: "manual" | "auto";
};

type AppealCandidate = Pick<
  KeywordInput,
  "keyword" | "monthlyVolume" | "yoyChangePct" | "source" | "checkedAt" | "appealFlag"
>;

/** 월 검색량 → 전년비 → 출처/조회일 순 (값이 없으면 뒤로) */
function compareAppeal(a: AppealCandidate, b: AppealCandidate): number {
  const desc = (x: number | null, y: number | null) => (y ?? -Infinity) - (x ?? -Infinity);
  return (
    desc(a.monthlyVolume, b.monthlyVolume) ||
    desc(a.yoyChangePct, b.yoyChangePct) ||
    Number(!!b.source) - Number(!!a.source) ||
    (b.checkedAt ?? "").localeCompare(a.checkedAt ?? "")
  );
}

/**
 * 바이어 어필용 핵심 키워드 선별 (최대 3개).
 * - 사용자가 지정한 키워드가 있으면 그것만 사용 (최우선).
 * - 지정이 없으면 월 검색량 → 전년비 → 출처/조회일 순으로 상위 3개를 자동 추천.
 * 제안서에는 수치가 있어야 하므로 검색량이 입력된 키워드만 대상으로 한다.
 */
export function selectAppealKeywords<T extends AppealCandidate>(keywords: T[]): AppealSelection<T> {
  const usable = keywords.filter((k) => k.keyword.trim().length > 0 && k.monthlyVolume !== null);
  const flagged = usable.filter((k) => k.appealFlag);
  const mode = flagged.length > 0 ? "manual" : "auto";
  const rows = [...(mode === "manual" ? flagged : usable)].sort(compareAppeal).slice(0, APPEAL_MAX);
  return { rows, mode };
}
