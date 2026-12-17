"use client";

import type { ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { inputCls } from "@/components/input-styles";
import type { IngredientRow, TestRow } from "@/lib/domain/catalog";

/** 제품등록 B안: 번호가 붙은 입력 블록 (오른쪽 항목 목록에서 #id 로 이동) */
export function Block({ id, no, title, desc, children }: { id: string; no: number; title: string; desc?: string; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-zinc-200 bg-panel p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-sm font-semibold text-white dark:bg-white dark:text-zinc-900">
          {no}
        </span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          {desc && <p className="text-xs text-zinc-500">{desc}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

/** 여러 개 고르는 칩 (값은 키, 화면에는 한국어 라벨) */
export function ChipSet<K extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { key: K; ko: string }[];
  value: K[];
  onChange: (v: K[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.key);
        return (
          <button
            key={o.key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== o.key) : [...value, o.key])}
            className={`rounded-full border px-3 py-1.5 text-sm ${
              on
                ? "border-violet-500 bg-violet-50 font-medium text-violet-800 dark:bg-violet-950 dark:text-violet-200"
                : "border-zinc-300 text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-400"
            }`}
          >
            {o.ko}
          </button>
        );
      })}
    </div>
  );
}

function AddBtn({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 self-start rounded-md px-2 py-1.5 text-sm font-medium text-violet-700 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-950"
    >
      <Plus className="size-4" aria-hidden />
      {children}
    </button>
  );
}

function RemoveBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex min-h-9 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
    >
      <X className="size-4" />
    </button>
  );
}

type Col<R> = { key: keyof R & string; label: string; placeholder: string };

/** 행 추가·삭제가 되는 작은 표. 모바일에서는 행마다 박스로 쌓는다 */
function RowsEditor<R extends Record<string, string>>({
  rows,
  onChange,
  cols,
  grid,
  empty,
  addLabel,
  noun,
}: {
  rows: R[];
  onChange: (rows: R[]) => void;
  cols: Col<R>[];
  grid: string;
  empty: R;
  addLabel: string;
  noun: string;
}) {
  const update = (i: number, key: keyof R, value: string) => onChange(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  return (
    <div className="flex flex-col gap-2">
      <div className={`hidden gap-2 px-0.5 text-xs font-medium text-zinc-500 sm:grid ${grid}`}>
        {cols.map((c) => (
          <span key={c.key}>{c.label}</span>
        ))}
        <span />
      </div>
      {rows.map((row, i) => (
        <div key={i} className={`grid gap-2 rounded-lg border border-zinc-200 p-2 sm:border-0 sm:p-0 dark:border-zinc-800 ${grid}`}>
          {cols.map((c) => (
            <input
              key={c.key}
              className={inputCls}
              aria-label={`${noun} ${i + 1} ${c.label}`}
              placeholder={c.placeholder}
              value={row[c.key]}
              onChange={(e) => update(i, c.key, e.target.value)}
            />
          ))}
          <RemoveBtn label={`${noun} ${i + 1} 삭제`} onClick={() => onChange(rows.filter((_, j) => j !== i))} />
        </div>
      ))}
      <AddBtn onClick={() => onChange([...rows, { ...empty }])}>{addLabel}</AddBtn>
    </div>
  );
}

export function IngredientRows({ rows, onChange }: { rows: IngredientRow[]; onChange: (rows: IngredientRow[]) => void }) {
  return (
    <RowsEditor
      rows={rows}
      onChange={onChange}
      noun="성분"
      grid="sm:grid-cols-[1fr_110px_2fr_32px]"
      empty={{ name: "", amount: "", effect: "" }}
      addLabel="성분 추가"
      cols={[
        { key: "name", label: "성분명", placeholder: "예: ナイアシンアミド" },
        { key: "amount", label: "함량", placeholder: "예: 10,000ppm" },
        { key: "effect", label: "효능", placeholder: "예: くすみケア・トーンアップ" },
      ]}
    />
  );
}

export function TestRows({ rows, onChange }: { rows: TestRow[]; onChange: (rows: TestRow[]) => void }) {
  return (
    <RowsEditor
      rows={rows}
      onChange={onChange}
      noun="시험"
      grid="sm:grid-cols-[2fr_1fr_1fr_32px]"
      empty={{ item: "", result: "", ref: "" }}
      addLabel="시험 결과 추가"
      cols={[
        { key: "item", label: "시험·임상 항목", placeholder: "예: 肌のツヤ改善" },
        { key: "result", label: "결과", placeholder: "예: 使用4週後 +8.3%" },
        { key: "ref", label: "기관·번호", placeholder: "예: KDRI-2025-1408" },
      ]}
    />
  );
}
