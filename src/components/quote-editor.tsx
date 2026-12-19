"use client";

import { useState, useTransition } from "react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import { saveQuote } from "@/app/(app)/deals/actions";
import { inputCls } from "@/components/input-styles";
import { QUOTE_TONE as STATUS_TONE } from "@/components/deal-tones";
import { CURRENCIES, QUOTE_LABEL, QUOTE_STATUSES, formatMoney, type Currency, type QuoteStatus } from "@/lib/domain/deal";
import { QUOTE_HINT } from "@/lib/domain/hints";

export type QuoteView = {
  id: string;
  unitPrice: number | null;
  currency: string;
  moq: number | null;
  leadTimeDays: number | null;
  incoterms: string | null;
  validUntil: string | null;
  status: QuoteStatus;
  note: string | null;
  updatedAt: string;
};

const missing = <span className="text-zinc-400">미입력</span>;

/** 제안 기록 단위 견적 목록 + 추가·수정 */
export function QuoteEditor({ outreachId, quotes }: { outreachId: string; quotes: QuoteView[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);

  return (
    <div className="flex flex-col gap-3">
      {quotes.length === 0 && editing !== "new" && (
        <p className="text-sm text-zinc-500">아직 견적이 없습니다. 바이어가 관심·샘플 요청을 보인 뒤 조건을 기록하세요.</p>
      )}
      {quotes.map((q) =>
        editing === q.id ? (
          <QuoteForm key={q.id} outreachId={outreachId} quote={q} onDone={() => setEditing(null)} />
        ) : (
          <div key={q.id} className="rounded-xl border border-zinc-200 p-3 text-sm dark:border-zinc-800">
            <div className="flex items-start justify-between gap-2">
              <p className="flex items-center gap-2">
                <span title={QUOTE_HINT[q.status]} className={`cursor-help rounded px-1.5 py-0.5 text-xs font-medium ${STATUS_TONE[q.status]}`}>
                  {QUOTE_LABEL[q.status]}
                </span>
                <b>{q.unitPrice !== null ? formatMoney(q.unitPrice, q.currency) : missing}</b>
                <span className="text-xs text-zinc-500">/ 개</span>
              </p>
              <button
                type="button"
                onClick={() => setEditing(q.id)}
                className="rounded-md border border-zinc-300 px-2 py-0.5 text-xs hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                수정
              </button>
            </div>
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
              <Item label="MOQ">{q.moq !== null ? `${q.moq.toLocaleString()}개` : missing}</Item>
              <Item label="리드타임">{q.leadTimeDays !== null ? `${q.leadTimeDays}일` : missing}</Item>
              <Item label="조건">{q.incoterms ?? missing}</Item>
              <Item label="유효기한">{q.validUntil ?? missing}</Item>
            </dl>
            {q.note && <p className="mt-2 whitespace-pre-line text-xs text-zinc-600 dark:text-zinc-400">{q.note}</p>}
            <p className="mt-1 text-[11px] text-zinc-400">수정 {q.updatedAt}</p>
          </div>
        ),
      )}
      {editing === "new" ? (
        <QuoteForm outreachId={outreachId} onDone={() => setEditing(null)} />
      ) : (
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="self-start rounded-full border border-dashed border-zinc-400 px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          + 견적 추가
        </button>
      )}
    </div>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-zinc-500">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function QuoteForm({ outreachId, quote, onDone }: { outreachId: string; quote?: QuoteView; onDone: () => void }) {
  const [v, setV] = useState({
    unitPrice: quote?.unitPrice?.toString() ?? "",
    currency: (quote?.currency ?? "JPY") as Currency,
    moq: quote?.moq?.toString() ?? "",
    leadTimeDays: quote?.leadTimeDays?.toString() ?? "",
    incoterms: quote?.incoterms ?? "",
    validUntil: quote?.validUntil ?? "",
    status: quote?.status ?? ("DRAFT" as QuoteStatus),
    note: quote?.note ?? "",
  });
  const [errors, setErrors] = useState<string[]>([]);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border border-violet-300 p-3 text-sm dark:border-violet-800"
      onSubmit={(e) => {
        e.preventDefault();
        setErrors([]);
        startTransition(async () => {
          const r = await saveQuote(quote?.id ?? null, { outreachId, ...v });
          if (r.ok) onDone();
          else setErrors(r.errors);
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="공급 단가">
          <input className={inputCls} inputMode="decimal" value={v.unitPrice} onChange={set("unitPrice")} />
        </Field>
        <Field label="통화">
          <select className={inputCls} value={v.currency} onChange={set("currency")}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="MOQ (개)">
          <input className={inputCls} inputMode="numeric" value={v.moq} onChange={set("moq")} />
        </Field>
        <Field label="리드타임 (일)">
          <input className={inputCls} inputMode="numeric" value={v.leadTimeDays} onChange={set("leadTimeDays")} />
        </Field>
        <Field label="거래 조건">
          <input className={inputCls} placeholder="FOB / CIF / DDP" value={v.incoterms} onChange={set("incoterms")} />
        </Field>
        <Field label="유효기한">
          <input type="date" className={inputCls} value={v.validUntil} onChange={set("validUntil")} />
        </Field>
        <Field label="상태">
          <select className={inputCls} value={v.status} onChange={set("status")}>
            {QUOTE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {QUOTE_LABEL[s]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="협의 메모">
        <textarea className={inputCls} rows={2} value={v.note} onChange={set("note")} />
      </Field>
      {errors.length > 0 && (
        <ul className="rounded-lg bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
          {errors.map((e) => (
            <li key={e}>・{e}</li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending || readOnly}
          title={readOnly ? READ_ONLY_TITLE : undefined}
          className="rounded-lg bg-zinc-900 px-3 py-1.5 font-medium text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
        >
          {pending ? "저장 중..." : quote ? "수정 저장" : "견적 저장"}
        </button>
        <button type="button" onClick={onDone} className="rounded-lg border border-zinc-300 px-3 py-1.5 dark:border-zinc-700">
          취소
        </button>
        <ReadOnlyHint />
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium">{label}</span>
      {children}
    </label>
  );
}
