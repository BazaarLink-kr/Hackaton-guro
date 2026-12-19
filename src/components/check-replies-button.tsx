"use client";

import { useState, useTransition } from "react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { checkReplies } from "@/app/(app)/outreach/reply-actions";

/** Gmail 받은편지함(IMAP)에서 바이어 회신을 확인해 기록 */
export function CheckRepliesButton() {
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();

  function run() {
    setMsg(null);
    startTransition(async () => {
      const r = await checkReplies();
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      if (r.pending === 0) return setMsg({ ok: true, text: "답장을 기다리는 제안이 없어요." });
      setMsg({
        ok: true,
        text: r.recorded.length
          ? `답장 ${r.recorded.length}건을 찾았어요: ${r.recorded.map((x) => x.buyer).join(", ")}`
          : `새 답장이 없어요 (기다리는 제안 ${r.pending}건 확인)`,
      });
      if (r.recorded.length) router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2">
      {msg && (
        <span className={`max-w-[320px] truncate text-xs ${msg.ok ? "text-emerald-600" : "text-red-600"}`} title={msg.text}>
          {msg.text}
        </span>
      )}
      <ReadOnlyHint />
      <button
        type="button"
        onClick={run}
        disabled={pending || readOnly}
        title={readOnly ? READ_ONLY_TITLE : undefined}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-violet-300 px-2.5 py-1 text-sm font-medium text-violet-700 hover:bg-violet-50 disabled:opacity-50 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950"
      >
        <MailCheck className="size-4" aria-hidden />
        {pending ? "확인 중…" : "답장 확인"}
      </button>
    </div>
  );
}
