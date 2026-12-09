"use client";

import { inputCls } from "@/components/input-styles";
import { newRow, type KeywordRow } from "@/lib/form-state";
import { KEYWORD_TYPES, KEYWORD_TYPE_LABEL } from "@/lib/domain/types";

/** 일본 검색 키워드 행 추가·삭제 및 유형/검색량/증감률/출처/조회일 입력 */
export function KeywordRows({ rows, onChange }: { rows: KeywordRow[]; onChange: (rows: KeywordRow[]) => void }) {
  const setRow = (rowId: string, key: keyof KeywordRow, value: string) =>
    onChange(rows.map((r) => (r.rowId === rowId ? { ...r, [key]: value } : r)));

  return (
      <div className="flex flex-col gap-2">
        <div className="hidden grid-cols-[110px_1fr_110px_90px_1fr_130px_32px] gap-2 text-xs text-zinc-500 md:grid">
          <span>유형</span>
          <span>키워드 (일본어)</span>
          <span>월 검색량</span>
          <span>전년비 %</span>
          <span>출처</span>
          <span>조회일</span>
          <span />
        </div>
        {rows.map((r) => (
          <div key={r.rowId} className="grid grid-cols-2 gap-2 md:grid-cols-[110px_1fr_110px_90px_1fr_130px_32px]">
            <select className={inputCls} value={r.type} onChange={(e) => setRow(r.rowId, "type", e.target.value)}>
              {KEYWORD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {KEYWORD_TYPE_LABEL[t].ko}
                </option>
              ))}
            </select>
            <input className={inputCls} placeholder="例: シカ 美容液" value={r.keyword} onChange={(e) => setRow(r.rowId, "keyword", e.target.value)} />
            <input className={inputCls} inputMode="numeric" placeholder="12,000" value={r.monthlyVolume} onChange={(e) => setRow(r.rowId, "monthlyVolume", e.target.value)} />
            <input className={inputCls} inputMode="decimal" placeholder="+35" value={r.yoyChangePct} onChange={(e) => setRow(r.rowId, "yoyChangePct", e.target.value)} />
            <input className={inputCls} placeholder="Google Keyword Planner" value={r.source} onChange={(e) => setRow(r.rowId, "source", e.target.value)} />
            <input className={inputCls} type="date" value={r.checkedAt} onChange={(e) => setRow(r.rowId, "checkedAt", e.target.value)} />
            <button
              type="button"
              aria-label="행 삭제"
              className="rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-red-600 dark:hover:bg-zinc-800"
              onClick={() => onChange(rows.filter((x) => x.rowId !== r.rowId))}
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          className="self-start rounded-md border border-dashed border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
          onClick={() => onChange([...rows, newRow()])}
        >
          + 키워드 추가
        </button>
      </div>
  );
}
