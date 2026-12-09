"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { createOutreach } from "@/app/outreach/actions";
import { inputCls } from "@/components/input-styles";
import { SEND_LABEL, SEND_STATUSES, type SendStatus } from "@/lib/domain/outreach";

type BuyerOption = { id: string; companyName: string; segmentName: string; priority: string };

/** 현재 최신 초안 버전으로 특정 바이어 대상 제안 기록 추가 (1단계: 발송은 수동, 상태만 기록) */
export function OutreachRecorder({ assessmentId, buyers }: { assessmentId: string; buyers: BuyerOption[] }) {
  const [buyerId, setBuyerId] = useState("");
  const [sendStatus, setSendStatus] = useState<SendStatus>("DRAFT_READY");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  if (buyers.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        등록된 바이어가 없습니다.{" "}
        <Link href="/buyers/new" className="underline">
          바이어 등록
        </Link>
      </p>
    );
  }

  function submit() {
    setMsg(null);
    startTransition(async () => {
      const r = await createOutreach({ assessmentId, buyerId, sendStatus, notes });
      if (r.ok) {
        setBuyerId("");
        setNotes("");
        setMsg({ ok: true, text: r.message ?? "기록됨" });
      } else setMsg({ ok: false, text: r.errors.join(" ") });
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
        <select className={inputCls} value={buyerId} onChange={(e) => setBuyerId(e.target.value)} aria-label="대상 바이어">
          <option value="">대상 바이어 선택</option>
          {buyers.map((b) => (
            <option key={b.id} value={b.id}>
              [{b.priority}] {b.companyName} — {b.segmentName}
            </option>
          ))}
        </select>
        <select
          className={inputCls}
          value={sendStatus}
          onChange={(e) => setSendStatus(e.target.value as SendStatus)}
          aria-label="발송 상태"
        >
          {SEND_STATUSES.map((s) => (
            <option key={s} value={s}>
              {SEND_LABEL[s]}
            </option>
          ))}
        </select>
      </div>
      <input className={inputCls} placeholder="메모 (선택)" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={pending || !buyerId}
          onClick={submit}
          className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white hover:bg-zinc-700 disabled:opacity-40 dark:bg-white dark:text-zinc-900"
        >
          {pending ? "기록 중..." : "제안 기록 추가"}
        </button>
        <span className="text-xs text-zinc-500">현재 최신 KO/JA 초안 버전이 함께 기록됩니다.</span>
        {msg && <span className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}
