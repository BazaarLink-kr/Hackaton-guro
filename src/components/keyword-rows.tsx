"use client";

import { useState, useTransition } from "react";
import { inputCls } from "@/components/input-styles";
import { lookupYahooJapan } from "@/app/assessments/yahoo-action";
import { YAHOO_SOURCE, isYahooSource, yahooSearchUrl } from "@/lib/domain/yahoo-counts";
import { newRow, type KeywordRow } from "@/lib/form-state";
import { KEYWORD_TYPES, KEYWORD_TYPE_LABEL } from "@/lib/domain/types";
import { APPEAL_MAX, selectAppealKeywords } from "@/lib/domain/keywords";

/** 일본 검색 키워드 행 추가·삭제 및 유형/검색량/증감률/출처/조회일 입력 */
export function KeywordRows({ rows, onChange }: { rows: KeywordRow[]; onChange: (rows: KeywordRow[]) => void }) {
  const setRow = (rowId: string, key: keyof KeywordRow, value: string) =>
    onChange(
      rows.map((r) => {
        if (r.rowId !== rowId) return r;
        // 키워드가 바뀌면 이전 Yahoo 조회값은 다른 키워드의 값이므로 비움
        const changed = key === "keyword" && value !== r.keyword;
        const reset = !changed
          ? {}
          : {
              yahooWebHits: "",
              yahooShoppingHits: "",
              yahooCheckedAt: "",
              // Yahoo 조회로 채운 검색량도 이전 키워드의 값이므로 함께 비움
              ...(isYahooSource(r.source)
                ? {
                    monthlyVolume: "",
                    yoyChangePct: "",
                    source: "",
                    checkedAt: "",
                  }
                : {}),
            };
        return { ...r, [key]: value, ...reset };
      }),
    );
  const patchRow = (rowId: string, patch: Partial<KeywordRow>) =>
    onChange(rows.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));

  const flaggedCount = rows.filter((r) => r.appealFlag).length;

  return (
    <div className="flex flex-col gap-2">
      <div className="hidden grid-cols-[88px_minmax(0,1.6fr)_88px_68px_minmax(0,1fr)_132px_36px_28px] gap-2 text-xs text-zinc-500 md:grid">
        <span>유형</span>
        <span>키워드 (일본어)</span>
        <span>월 검색량</span>
        <span>전년비 %</span>
        <span>출처</span>
        <span>조회일</span>
        <span title={`제안서에 노출할 핵심 키워드 직접 지정 (최대 ${APPEAL_MAX}개)`}>어필</span>
        <span />
      </div>
      {rows.map((r) => (
        <div key={r.rowId} className="flex flex-col gap-1">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-[88px_minmax(0,1.6fr)_88px_68px_minmax(0,1fr)_132px_36px_28px]">
            <select className={inputCls} value={r.type} onChange={(e) => setRow(r.rowId, "type", e.target.value)}>
              {KEYWORD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {KEYWORD_TYPE_LABEL[t].ko}
                </option>
              ))}
            </select>
            <input
              className={inputCls}
              placeholder="例: シカ 美容液"
              value={r.keyword}
              onChange={(e) => setRow(r.rowId, "keyword", e.target.value)}
            />
            <input
              className={inputCls}
              inputMode="numeric"
              placeholder="12,000"
              value={r.monthlyVolume}
              onChange={(e) => setRow(r.rowId, "monthlyVolume", e.target.value)}
            />
            <input
              className={inputCls}
              inputMode="decimal"
              placeholder="+35"
              value={r.yoyChangePct}
              onChange={(e) => setRow(r.rowId, "yoyChangePct", e.target.value)}
            />
            <input
              className={inputCls}
              placeholder="Google Keyword Planner"
              value={r.source}
              onChange={(e) => setRow(r.rowId, "source", e.target.value)}
            />
            <input
              className={inputCls}
              type="date"
              value={r.checkedAt}
              onChange={(e) => setRow(r.rowId, "checkedAt", e.target.value)}
            />
            <label
              className="flex items-center justify-center gap-1 text-xs text-zinc-500"
              title={`제안서에 노출할 핵심 키워드로 지정 (최대 ${APPEAL_MAX}개)`}
            >
              <input
                type="checkbox"
                checked={r.appealFlag}
                disabled={!r.appealFlag && flaggedCount >= APPEAL_MAX}
                onChange={(e) => patchRow(r.rowId, { appealFlag: e.target.checked })}
              />
              <span className="md:sr-only">어필</span>
            </label>
            <button
              type="button"
              aria-label="행 삭제"
              className="rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-red-600 dark:hover:bg-zinc-800"
              onClick={() => onChange(rows.filter((x) => x.rowId !== r.rowId))}
            >
              ✕
            </button>
          </div>
          <YahooLookup row={r} onResult={(patch) => patchRow(r.rowId, patch)} />
        </div>
      ))}
      <button
        type="button"
        className="self-start rounded-md border border-dashed border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
        onClick={() => onChange([...rows, newRow()])}
      >
        + 키워드 추가
      </button>
      <AppealSummary rows={rows} />
    </div>
  );
}

const toNum = (v: string) =>
  v.trim() === "" || Number.isNaN(Number(v.replace(/[,\s]/g, ""))) ? null : Number(v.replace(/[,\s]/g, ""));

/** 제안서에 노출될 핵심 키워드 미리보기 (직접 지정 > 자동 추천) */
function AppealSummary({ rows }: { rows: KeywordRow[] }) {
  const { rows: picked, mode } = selectAppealKeywords(
    rows.map((r) => ({
      keyword: r.keyword,
      monthlyVolume: toNum(r.monthlyVolume),
      yoyChangePct: toNum(r.yoyChangePct),
      source: r.source || null,
      checkedAt: r.checkedAt || null,
      appealFlag: r.appealFlag,
    })),
  );
  const flaggedNoVolume = rows.filter((r) => r.appealFlag && toNum(r.monthlyVolume) === null && r.keyword.trim());
  return (
    <div className="rounded-lg bg-violet-50 p-3 text-xs text-violet-900 dark:bg-violet-950 dark:text-violet-200">
      <p>
        <span className="font-medium">제안서 노출 핵심 키워드</span>{" "}
        {picked.length ? picked.map((r) => r.keyword).join(" · ") : "없음 (검색량이 입력된 키워드가 없습니다)"}
        <span className="text-violet-600 dark:text-violet-400">
          {" "}
          — {mode === "manual" ? "직접 지정" : `자동 추천 (월 검색량 → 전년비 → 출처·조회일 순, 최대 ${APPEAL_MAX}개)`}
        </span>
      </p>
      {mode === "auto" && picked.length > 0 && (
        <p className="mt-0.5 text-violet-600 dark:text-violet-400">바꾸려면 [어필]에 직접 체크하세요.</p>
      )}
      {flaggedNoVolume.length > 0 && (
        <p className="mt-0.5 text-amber-700 dark:text-amber-300">
          검색량이 없는 키워드는 제안서에 표시되지 않습니다: {flaggedNoVolume.map((r) => r.keyword).join(", ")}
        </p>
      )}
    </div>
  );
}

const nf = new Intl.NumberFormat("ko-KR");
/** ISO 시각 → 사용자 로컬 기준 YYYY-MM-DD */
const localDate = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const fmtTime = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString("ko-KR", {
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

/** 키워드 1행: Yahoo! JAPAN 조회 버튼 + 참고 지표(웹 결과 수·쇼핑 상품 수) 표시 */
function YahooLookup({ row, onResult }: { row: KeywordRow; onResult: (patch: Partial<KeywordRow>) => void }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const keyword = row.keyword.trim();
  const hasResult = row.yahooCheckedAt !== "";

  function run() {
    setError(null);
    startTransition(async () => {
      const res = await lookupYahooJapan(keyword);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onResult({
        // 웹 검색 결과 수 → 검색량 칸 자동 기입. 전년 대비는 Yahoo에서 비교 불가 → 비움(null)
        monthlyVolume: res.webHits === null ? "" : String(res.webHits),
        yoyChangePct: "",
        source: YAHOO_SOURCE,
        checkedAt: localDate(res.checkedAt),
        yahooWebHits: res.webHits === null ? "" : String(res.webHits),
        yahooShoppingHits: res.shoppingHits === null ? "" : String(res.shoppingHits),
        yahooCheckedAt: res.checkedAt,
      });
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-1 text-xs md:pl-[96px]">
      <button
        type="button"
        disabled={!keyword || pending}
        onClick={run}
        className="rounded-md border border-violet-300 px-2 py-0.5 font-medium text-violet-700 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950"
      >
        {pending ? "조회 중…" : hasResult ? "Yahoo 재조회" : "Yahoo! JAPAN 조회"}
      </button>
      {hasResult && (
        <span className="text-zinc-600 dark:text-zinc-300">
          웹 결과{" "}
          <b className="tabular-nums">{row.yahooWebHits ? `約${nf.format(Number(row.yahooWebHits))}件` : "-"}</b>
          {" · "}쇼핑 상품{" "}
          <b className="tabular-nums">
            {row.yahooShoppingHits ? `${nf.format(Number(row.yahooShoppingHits))}件` : "-"}
          </b>
          <span className="text-zinc-400"> · {fmtTime(row.yahooCheckedAt)} 조회 · 웹 결과 수를 검색량에 기록</span>
        </span>
      )}
      {keyword && (
        <a
          href={yahooSearchUrl(keyword)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-zinc-400 underline hover:text-violet-600"
        >
          새 탭에서 보기
        </a>
      )}
      {error && <span className="text-red-600">{error}</span>}
    </div>
  );
}
