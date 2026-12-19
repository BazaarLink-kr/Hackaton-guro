"use client";

import { useState, useTransition } from "react";
import { inputCls } from "@/components/input-styles";
import { connectLead, setAdminNote, setInviteStatus, setLeadStatus } from "@/app/(app)/admin/inbox/actions";
import type { ActionResult } from "@/app/(app)/assessments/actions";
import { INVITE_STATUS_LABEL, LEAD_STATUS_LABEL } from "@/lib/domain/leads";


function useAction() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const run = (fn: () => Promise<ActionResult>) => start(async () => setResult(await fn()));
  return { pending, result, run };
}

function ResultText({ result }: { result: ActionResult | null }) {
  if (!result) return null;
  return result.ok ? (
    <span role="status" className="text-xs text-emerald-600 dark:text-emerald-400">
      {result.message ?? "저장했습니다."}
    </span>
  ) : (
    <span role="alert" className="text-xs text-red-600 dark:text-red-400">
      {result.errors.join(" ")}
    </span>
  );
}

/** 접수 건 상태 select — 바꾸는 즉시 저장 */
export function StatusSelect({ kind, id, value }: { kind: "invite" | "lead"; id: string; value: string }) {
  const { pending, result, run } = useAction();
  const labels: Record<string, string> = kind === "invite" ? INVITE_STATUS_LABEL : LEAD_STATUS_LABEL;
  return (
    <div className="flex flex-col gap-1">
      <select
        aria-label="상태"
        defaultValue={value}
        disabled={pending}
        className={`${inputCls} w-auto`}
        onChange={(e) => {
          const next = e.target.value;
          run(() => (kind === "invite" ? setInviteStatus(id, next) : setLeadStatus(id, next)));
        }}
      >
        {Object.entries(labels).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <ResultText result={result} />
    </div>
  );
}

/** 운영자 메모 — [메모 저장]으로 저장 */
export function NoteField({ kind, id, value }: { kind: "invite" | "lead"; id: string; value: string | null }) {
  const { pending, result, run } = useAction();
  const [note, setNote] = useState(value ?? "");
  return (
    <div className="flex flex-col gap-1">
      <textarea
        aria-label="운영자 메모"
        rows={2}
        maxLength={1000}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className={inputCls}
        placeholder="운영자 메모"
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => setAdminNote(kind, id, note))}
          className="rounded-md border border-zinc-300 px-2.5 py-1 text-xs hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          메모 저장
        </button>
        <ResultText result={result} />
      </div>
    </div>
  );
}

/** 바이어 접수 → 판매자 회사 연결 */
/** suitable: 관심 카테고리가 맞는 판매자(정렬된 순서) — 선택 목록 위쪽에 따로 묶는다 */
export function ConnectControl({
  leadId,
  sellers,
  suitable = [],
}: {
  leadId: string;
  sellers: { id: string; name: string }[];
  suitable?: { id: string; name: string }[];
}) {
  const { pending, result, run } = useAction();
  const [orgId, setOrgId] = useState("");
  if (sellers.length === 0) return <p className="text-xs text-zinc-500">연결할 판매자 회사가 없습니다.</p>;
  const suitableIds = new Set(suitable.map((s) => s.id));
  const others = sellers.filter((s) => !suitableIds.has(s.id));
  const options = (list: { id: string; name: string }[]) =>
    list.map((s) => (
      <option key={s.id} value={s.id}>
        {s.name}
      </option>
    ));
  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-2">
        <select aria-label="연결할 판매자" value={orgId} onChange={(e) => setOrgId(e.target.value)} className={`${inputCls} w-auto`}>
          <option value="">판매자 선택</option>
          {suitable.length > 0 ? (
            <>
              <optgroup label="카테고리가 맞는 판매자">{options(suitable)}</optgroup>
              {others.length > 0 && <optgroup label="그 외 판매자">{options(others)}</optgroup>}
            </>
          ) : (
            options(sellers)
          )}
        </select>
        <button
          type="button"
          disabled={pending || !orgId}
          onClick={() => run(() => connectLead(leadId, orgId))}
          className="shrink-0 whitespace-nowrap rounded-md bg-zinc-950 px-3 py-1 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-40 dark:bg-white dark:text-zinc-950"
        >
          연결
        </button>
      </div>
      <ResultText result={result} />
    </div>
  );
}
