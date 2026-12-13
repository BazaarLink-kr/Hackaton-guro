"use client";

import { useId, useState, useTransition } from "react";
import { inputCls } from "@/components/input-styles";
import { lookupYahooJapan } from "@/app/assessments/yahoo-action";
import { YAHOO_SOURCE, isYahooSource, yahooSearchUrl } from "@/lib/domain/yahoo-counts";
import { effectiveKeywordType, newRow, type FormState, type KeywordRow } from "@/lib/form-state";
import { KEYWORD_TYPES, KEYWORD_TYPE_LABEL, type KeywordType } from "@/lib/domain/types";
import { APPEAL_MAX, selectAppealKeywords } from "@/lib/domain/keywords";

/**
 * 일본 검색 키워드 행: 기본은 키워드·월 검색량·출처만.
 * 유형은 제품 정보로 자동 판정, 전년비와 유형 직접 선택은 [상세]에서. 조회일은 검색량을 입력한 날로 자동 기록.
 */
export function KeywordRows({
  rows,
  product,
  onChange,
}: {
  rows: KeywordRow[];
  product: FormState["product"];
  onChange: (rows: KeywordRow[]) => void;
}) {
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
        // 검색량을 새로 적으면 조회일은 저장 시 오늘 날짜로 다시 기록
        const redate = key === "monthlyVolume" && value !== r.monthlyVolume ? { checkedAt: "" } : {};
        return { ...r, [key]: value, ...reset, ...redate };
      }),
    );
  const patchRow = (rowId: string, patch: Partial<KeywordRow>) =>
    onChange(rows.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));

  return (
    <div className="flex flex-col gap-3">
      <div className={`hidden gap-2 text-xs text-zinc-500 md:grid ${GRID}`}>
        <span>키워드 (일본어)</span>
        <span>월 검색량</span>
        <span>출처</span>
        <span />
      </div>
      {rows.map((r) => (
        <KeywordRowItem
          key={r.rowId}
          row={r}
          product={product}
          onField={(key, value) => setRow(r.rowId, key, value)}
          onPatch={(patch) => patchRow(r.rowId, patch)}
          onRemove={() => onChange(rows.filter((x) => x.rowId !== r.rowId))}
        />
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

const GRID = "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_28px] md:grid-cols-[minmax(0,1.6fr)_120px_minmax(0,1fr)_28px]";

function KeywordRowItem({
  row: r,
  product,
  onField,
  onPatch,
  onRemove,
}: {
  row: KeywordRow;
  product: FormState["product"];
  onField: (key: keyof KeywordRow, value: string) => void;
  onPatch: (patch: Partial<KeywordRow>) => void;
  onRemove: () => void;
}) {
  // 직접 고른 유형이나 전년비가 있으면 처음부터 펼쳐 보여줌
  const [open, setOpen] = useState(!r.typeAuto || r.yoyChangePct !== "");
  const detailId = useId();
  const eff = effectiveKeywordType(r, product);
  const typeText = KEYWORD_TYPE_LABEL[eff.type].ko;
  const typeNote = !r.typeAuto ? "직접 선택" : eff.inferred ? "자동" : r.keyword.trim() ? "자동 판정 불가 · 기본값" : "기본값";

  return (
    <div className="flex flex-col gap-1.5">
      <div className={`grid gap-2 ${GRID}`}>
        <input
          className={`${inputCls} col-span-2 md:col-span-1`}
          aria-label="키워드 (일본어)"
          placeholder="例: シカ 美容液"
          value={r.keyword}
          onChange={(e) => onField("keyword", e.target.value)}
        />
        <button
          type="button"
          aria-label="행 삭제"
          className="rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-red-600 md:order-last dark:hover:bg-zinc-800"
          onClick={onRemove}
        >
          ✕
        </button>
        <input
          className={inputCls}
          aria-label="월 검색량"
          inputMode="numeric"
          placeholder="월 검색량"
          value={r.monthlyVolume}
          onChange={(e) => onField("monthlyVolume", e.target.value)}
        />
        <input
          className={inputCls}
          aria-label="출처"
          placeholder="출처 (예: Keyword Planner)"
          value={r.source}
          onChange={(e) => onField("source", e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-1 text-xs">
        <span className="text-zinc-600 dark:text-zinc-300">
          유형 <b className="font-medium">{typeText}</b>
          <span className="text-zinc-400"> · {typeNote}</span>
        </span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailId}
          onClick={() => setOpen((v) => !v)}
          className="text-zinc-500 underline decoration-dotted underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          상세 {open ? "▾" : "▸"}
        </button>
        <YahooLookup row={r} onResult={onPatch} />
        {r.monthlyVolume.trim() && (
          <span className="text-zinc-400">조회일 {r.checkedAt || "저장 시 오늘 날짜"}</span>
        )}
      </div>

      {open && (
        <div id={detailId} className="flex flex-wrap items-end gap-3 rounded-lg bg-zinc-50 p-2.5 text-xs dark:bg-zinc-900">
          <label className="flex w-44 flex-col gap-1">
            <span className="text-zinc-500">유형</span>
            <select
              className={inputCls}
              value={r.typeAuto ? "AUTO" : r.type}
              onChange={(e) =>
                onPatch(
                  e.target.value === "AUTO"
                    ? { typeAuto: true }
                    : { typeAuto: false, type: e.target.value as KeywordType },
                )
              }
            >
              <option value="AUTO">자동 ({typeText})</option>
              {KEYWORD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {KEYWORD_TYPE_LABEL[t].ko}
                </option>
              ))}
            </select>
          </label>
          <label className="flex w-28 flex-col gap-1">
            <span className="text-zinc-500">전년비 % (선택)</span>
            <input
              className={inputCls}
              inputMode="decimal"
              placeholder="+35"
              value={r.yoyChangePct}
              onChange={(e) => onField("yoyChangePct", e.target.value)}
            />
          </label>
          <span className="pb-1.5 text-zinc-400">유형·전년비는 수요 점수에 반영되고, 전년비는 제안서에 「前年比」로 표기됩니다.</span>
        </div>
      )}
    </div>
  );
}

const toNum = (v: string) =>
  v.trim() === "" || Number.isNaN(Number(v.replace(/[,\s]/g, ""))) ? null : Number(v.replace(/[,\s]/g, ""));

/** 제안서에 노출될 핵심 키워드 미리보기 (자동 추천) */
function AppealSummary({ rows }: { rows: KeywordRow[] }) {
  const { rows: picked } = selectAppealKeywords(
    rows.map((r) => ({
      keyword: r.keyword,
      monthlyVolume: toNum(r.monthlyVolume),
      yoyChangePct: toNum(r.yoyChangePct),
      source: r.source || null,
      checkedAt: r.checkedAt || null,
      appealFlag: false,
    })),
  );
  return (
    <div className="rounded-lg bg-violet-50 p-3 text-xs text-violet-900 dark:bg-violet-950 dark:text-violet-200">
      <span className="font-medium">제안서 노출 핵심 키워드</span>{" "}
      {picked.length ? picked.map((r) => r.keyword).join(" · ") : "없음 (검색량이 입력된 키워드가 없습니다)"}
      <span className="text-violet-600 dark:text-violet-400"> — 월 검색량이 큰 순으로 자동 선택 (최대 {APPEAL_MAX}개)</span>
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
/** 조회 시각 표시. 시간대를 고정해야 서버(UTC) 렌더와 브라우저 렌더가 같아진다 (React #418 방지) */
const fmtTime = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString("ko-KR", {
        timeZone: "Asia/Seoul",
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
    <span className="contents">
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
    </span>
  );
}
