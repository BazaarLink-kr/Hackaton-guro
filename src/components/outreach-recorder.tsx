"use client";

import { useState, useTransition } from "react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import Link from "next/link";
import { createOutreach } from "@/app/(app)/outreach/actions";
import { inputCls } from "@/components/input-styles";
import { SEND_LABEL, SEND_STATUSES, type SendStatus } from "@/lib/domain/outreach";
import { findPlaceholders, gmailComposeUrl, mailtoUrl } from "@/lib/domain/compose";
import type { BuyerMatch } from "@/lib/domain/segment-match";

type BuyerOption = {
  id: string;
  companyName: string;
  segmentName: string;
  priority: string;
  email: string | null;
};
type JaDraft = { version: number; subject: string; body: string };

/**
 * 현재 최신 초안 버전으로 특정 바이어 대상 제안 기록 추가.
 * 저장된 최신 일본어 초안으로 Gmail/메일 앱 작성 창을 "발송 직전" 상태로 열고, 발송 후 기록한다.
 */
export function OutreachRecorder({
  assessmentId,
  buyers,
  jaDraft = null,
  recommended = [],
}: {
  assessmentId: string;
  buyers: BuyerOption[];
  jaDraft?: JaDraft | null;
  /** 2단계 세그먼트 매칭 결과 (상위 몇 명) — 누르면 대상 바이어로 선택 */
  recommended?: BuyerMatch[];
}) {
  const [buyerId, setBuyerId] = useState("");
  const [sendStatus, setSendStatus] = useState<SendStatus>("DRAFT_READY");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const [opened, setOpened] = useState(false);
  const buyer = buyers.find((b) => b.id === buyerId) ?? null;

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

  function submit(status: SendStatus = sendStatus) {
    setMsg(null);
    startTransition(async () => {
      const r = await createOutreach({
        assessmentId,
        buyerId,
        sendStatus: status,
        notes,
      });
      if (r.ok) {
        setBuyerId("");
        setNotes("");
        setOpened(false);
        setMsg({ ok: true, text: r.message ?? "기록됨" });
      } else setMsg({ ok: false, text: r.errors.join(" ") });
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {recommended.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
            추천 바이어 <span className="font-normal text-zinc-500">— 세그먼트 우선순위·선호·적합도 메모 기준, 누르면 선택</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {recommended.map((m) => (
              <button
                key={m.buyerId}
                type="button"
                title={m.reasons.join(" · ")}
                onClick={() => {
                  setBuyerId(m.buyerId);
                  setOpened(false);
                }}
                className={`rounded-lg border px-2.5 py-1 text-left text-xs ${
                  buyerId === m.buyerId
                    ? "border-violet-500 bg-violet-50 dark:bg-violet-950"
                    : "border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                }`}
              >
                <span className="font-semibold">
                  [{m.priority}] {m.companyName}
                </span>
                <span className="block text-zinc-500">
                  {m.reasons.slice(1).join(" · ") || m.segmentName}
                  {m.alreadyProposed && <span className="text-amber-700 dark:text-amber-400"> · 이 제품 제안 이력 있음</span>}
                  {!m.hasEmail && <span className="text-zinc-400"> · 이메일 미등록</span>}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
        <select
          className={inputCls}
          value={buyerId}
          onChange={(e) => {
            setBuyerId(e.target.value);
            setOpened(false);
          }}
          aria-label="대상 바이어"
        >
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
      {buyer && jaDraft && (
        <ComposePanel
          buyer={buyer}
          draft={jaDraft}
          opened={opened}
          pending={pending}
          onOpen={() => setOpened(true)}
          onSent={() => submit("SENT")}
        />
      )}
      <input className={inputCls} placeholder="메모 (선택)" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={pending || !buyerId || readOnly}
          title={readOnly ? READ_ONLY_TITLE : undefined}
          onClick={() => submit()}
          className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white hover:bg-zinc-700 disabled:opacity-40 dark:bg-white dark:text-zinc-900"
        >
          {pending ? "기록 중..." : "제안 기록 추가"}
        </button>
        <ReadOnlyHint />
        <span className="text-xs text-zinc-500">현재 최신 KO/JA 초안 버전이 함께 기록됩니다.</span>
        {msg && <span className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}

/** 선택한 바이어에게 보낼 일본어 메일을 Gmail / 메일 앱 작성 창으로 열기 (발송은 메일러에서 직접) */
function ComposePanel({
  buyer,
  draft,
  opened,
  pending,
  onOpen,
  onSent,
}: {
  buyer: BuyerOption;
  draft: JaDraft;
  opened: boolean;
  pending: boolean;
  onOpen: () => void;
  onSent: () => void;
}) {
  const readOnly = useReadOnly();
  const mail = { to: buyer.email, subject: draft.subject, body: draft.body };
  const placeholders = findPlaceholders(draft.body);
  const linkCls =
    "rounded-md border border-violet-300 px-3 py-1.5 text-sm font-medium text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950";

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed border-violet-300 bg-violet-50/50 p-3 dark:border-violet-800 dark:bg-violet-950/30">
      <div className="text-sm">
        <span className="font-semibold">메일 작성</span>{" "}
        <span className="text-zinc-500">
          — 일본어 초안 v{draft.version}(저장된 최신) · 받는 사람{" "}
          {buyer.email ? (
            <b className="text-zinc-700 dark:text-zinc-200">{buyer.email}</b>
          ) : (
            <b className="text-amber-700">이메일 미등록(메일러에서 입력)</b>
          )}
        </span>
      </div>
      {placeholders.length > 0 && (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          본문에 채워지지 않은 항목이 있습니다: {placeholders.join(" ")} — 보내는 사람(우리 회사) 정보를 넣고 초안을 다시
          생성·저장하거나 메일러에서 수정하세요.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <a href={gmailComposeUrl(mail)} target="_blank" rel="noopener noreferrer" onClick={onOpen} className={linkCls}>
          Gmail로 작성
        </a>
        <a href={mailtoUrl(mail)} onClick={onOpen} className={linkCls}>
          메일 앱으로 작성 (Thunderbird·Outlook)
        </a>
        {opened && (
          <button
            type="button"
            disabled={pending || readOnly}
            onClick={onSent}
            className="rounded-md bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-40"
          >
            {pending ? "기록 중..." : "발송했어요 → 발송 완료로 기록"}
          </button>
        )}
        {opened && <ReadOnlyHint />}
      </div>
      <p className="text-xs text-zinc-500">
        작성 창에 제목·본문이 채워진 상태로 열립니다. 발송은 메일러에서 직접 누르세요. 편집 중인 초안은 먼저 &quot;새
        버전으로 저장&quot;해야 반영됩니다.
      </p>
    </div>
  );
}
