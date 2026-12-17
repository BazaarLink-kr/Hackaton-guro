"use client";

import { useState, useTransition } from "react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import { saveComplianceCheck } from "@/app/(app)/compliance/actions";
import { inputCls } from "@/components/input-styles";
import {
  COMPLIANCE_ITEMS,
  COMPLIANCE_LABEL,
  COMPLIANCE_STATUSES,
  summarizeCompliance,
  type ComplianceStatus,
} from "@/lib/domain/compliance";

export type ComplianceCheckView = { item: string; status: ComplianceStatus; note: string | null; checkedAt: string | null };

export const COMPLIANCE_TONE: Record<ComplianceStatus, string> = {
  PENDING: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  NEEDS_REVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  CLEAR: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
};

export function ComplianceBadge({ status }: { status: ComplianceStatus }) {
  return <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${COMPLIANCE_TONE[status]}`}>{COMPLIANCE_LABEL[status]}</span>;
}

/** 제품 단위 성분·표기·규제 체크리스트 — 항목별 상태 선택 즉시 저장, 메모는 [저장] */
export function ComplianceChecklist({ productId, checks }: { productId: string; checks: ComplianceCheckView[] }) {
  const byItem = new Map(checks.map((c) => [c.item, c]));
  const summary = summarizeCompliance(checks);

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 text-sm">
        <ComplianceBadge status={summary.status} />
        <span className="text-xs text-zinc-500">
          통과 {summary.clear} · 확인 필요 {summary.needsReview} · 미점검 {summary.pending} / {summary.total}
        </span>
        <ReadOnlyHint />
      </p>
      <ul className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
        {COMPLIANCE_ITEMS.map((it) => (
          <CheckRow key={it.key} productId={productId} item={it} saved={byItem.get(it.key)} />
        ))}
      </ul>
      <p className="text-xs text-zinc-500">
        자동 판정이 아닌 점검 기록입니다. 성분 규제 해당 여부는 일본 化粧品基準·수입판매업자 확인을 근거로 남기세요.
      </p>
    </div>
  );
}

function CheckRow({
  productId,
  item,
  saved,
}: {
  productId: string;
  item: (typeof COMPLIANCE_ITEMS)[number];
  saved?: ComplianceCheckView;
}) {
  const [status, setStatus] = useState<ComplianceStatus>(saved?.status ?? "PENDING");
  const [note, setNote] = useState(saved?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const noteChanged = note !== (saved?.note ?? "");

  function save(next: { status?: ComplianceStatus; note?: string }) {
    setError(null);
    startTransition(async () => {
      const r = await saveComplianceCheck({ productId, item: item.key, status: next.status ?? status, note: next.note ?? note });
      if (!r.ok) setError(r.errors.join(" "));
    });
  }

  return (
    <li className={`flex flex-col gap-1.5 py-2.5 text-sm ${pending ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium">{item.label}</p>
          <p className="text-xs text-zinc-500">{item.hint}</p>
        </div>
        <select
          aria-label={`${item.label} 상태`}
          disabled={readOnly}
          title={readOnly ? READ_ONLY_TITLE : undefined}
          value={status}
          onChange={(e) => {
            const s = e.target.value as ComplianceStatus;
            setStatus(s);
            save({ status: s });
          }}
          className={`shrink-0 rounded-md border-0 px-1.5 py-0.5 text-xs font-medium ${COMPLIANCE_TONE[status]}`}
        >
          {COMPLIANCE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {COMPLIANCE_LABEL[s]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-1.5">
        <input className={`${inputCls} text-xs`} placeholder="근거·확인 메모 (선택)" disabled={readOnly} value={note} onChange={(e) => setNote(e.target.value)} />
        {noteChanged && (
          <button
            type="button"
            onClick={() => save({ note })}
            disabled={readOnly}
            className="shrink-0 rounded-md bg-zinc-900 px-2 text-xs text-white dark:bg-white dark:text-zinc-900"
          >
            저장
          </button>
        )}
      </div>
      {saved?.checkedAt && <p className="text-[11px] text-zinc-400">점검 {saved.checkedAt}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </li>
  );
}
