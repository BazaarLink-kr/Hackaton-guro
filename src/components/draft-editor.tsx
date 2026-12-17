"use client";

import { useState, useTransition } from "react";
import { ReadOnlyHint, useReadOnly } from "@/components/read-only";
import { regenerateDraft, saveDraft, setDraftStatus } from "@/app/(app)/assessments/actions";
import { CopyButton } from "@/components/copy-button";
import { findHangulLines } from "@/lib/domain/proposal-ja";
import { findClaimRisks } from "@/lib/domain/compliance";
import { DRAFT_STATUSES, DRAFT_STATUS_LABEL, type DraftStatus } from "@/lib/domain/types";

export type DraftView = {
  id: string;
  version: number;
  subject: string;
  body: string;
  status: DraftStatus;
  createdAt: string;
};

type Lang = "KO" | "JA";
const LANG_LABEL: Record<Lang, string> = { JA: "日本語 (바이어 발송용)", KO: "한국어 (내부 검토용)" };

/** drafts는 언어별로 version 내림차순 (첫 번째가 최신) */
export function DraftEditor({ assessmentId, drafts }: { assessmentId: string; drafts: Record<Lang, DraftView[]> }) {
  const [lang, setLang] = useState<Lang>("JA");
  const list = drafts[lang];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 rounded-lg bg-zinc-100 p-1 text-sm dark:bg-zinc-800">
        {(["JA", "KO"] as const).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            className={`flex-1 rounded-md px-3 py-1.5 ${
              lang === l ? "bg-white font-medium shadow-sm dark:bg-zinc-950" : "text-zinc-500"
            }`}
          >
            {LANG_LABEL[l]}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-zinc-500">초안이 없습니다.</p>
      ) : (
        // 새 버전이 저장되면 최신 id가 바뀌어 편집 상태를 리셋
        <DraftPanel key={`${lang}-${list[0].id}`} assessmentId={assessmentId} lang={lang} versions={list} />
      )}
    </div>
  );
}

function DraftPanel({ assessmentId, lang, versions }: { assessmentId: string; lang: Lang; versions: DraftView[] }) {
  const latest = versions[0];
  const [viewing, setViewing] = useState(latest.id);
  const [subject, setSubject] = useState(latest.subject);
  const [body, setBody] = useState(latest.body);
  const [status, setStatus] = useState<DraftStatus>(latest.status);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();

  const current = versions.find((v) => v.id === viewing) ?? latest;
  const dirty = subject !== current.subject || body !== current.body || status !== current.status;
  // 내용은 그대로이고 상태만 바뀌면 새 버전 없이 해당 버전의 상태만 변경
  const contentChanged = subject !== current.subject || body !== current.body;
  const hangul = lang === "JA" ? findHangulLines(subject + "\n" + body) : [];
  const claimRisks = lang === "JA" ? findClaimRisks(subject + "\n" + body) : [];

  function load(id: string) {
    const v = versions.find((x) => x.id === id);
    if (!v) return;
    setViewing(id);
    setSubject(v.subject);
    setBody(v.body);
    setStatus(v.status);
    setMsg(null);
  }

  const run = (fn: () => Promise<{ ok: boolean; message?: string; errors?: string[] }>) =>
    startTransition(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: r.message ?? "완료" } : { ok: false, text: (r.errors ?? []).join(" ") });
    });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-2">
          <span className="text-zinc-500">버전</span>
          <select
            value={viewing}
            onChange={(e) => load(e.target.value)}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-950"
          >
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                v{v.version} · {DRAFT_STATUS_LABEL[v.status]} · {v.createdAt}
                {v.id === latest.id ? " (최신)" : ""}
              </option>
            ))}
          </select>
        </label>
        {viewing !== latest.id && (
          <span className="text-xs text-amber-600">이전 버전 보기 중 — 저장하면 새 버전으로 복원됩니다.</span>
        )}
      </div>

      <input
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium dark:border-zinc-700 dark:bg-zinc-950"
        aria-label="제목"
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={28}
        className="rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm leading-relaxed dark:border-zinc-700 dark:bg-zinc-950"
        aria-label="본문"
      />

      {hangul.length > 0 && (
        <details className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          <summary className="cursor-pointer font-medium">
            일본어 초안에 한글이 포함된 줄 {hangul.length}개 — 발송 전 번역이 필요합니다
          </summary>
          <ul className="mt-2 list-disc pl-5">
            {hangul.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </details>
      )}

      {claimRisks.length > 0 && (
        <details className="rounded-lg bg-red-50 p-3 text-xs text-red-800 dark:bg-red-950 dark:text-red-200">
          <summary className="cursor-pointer font-medium">
            약기법상 화장품에 쓰기 어려운 표현 {claimRisks.length}줄 — 발송 전 확인하세요
          </summary>
          <ul className="mt-2 list-disc pl-5">
            {claimRisks.map((h, i) => (
              <li key={i}>
                {h.line} <span className="text-red-600 dark:text-red-400">({h.reasons.join(", ")})</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <CopyButton primary label="원클릭 복사" text={`${lang === "KO" ? "제목" : "件名"}：${subject}\n\n${body}`} />
        <CopyButton label="본문만 복사" text={body} />
        <span className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-700" />
        <label className="flex items-center gap-1.5 text-sm">
          <span className="text-zinc-500">상태</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as DraftStatus)}
            disabled={readOnly}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-950"
          >
            {DRAFT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {DRAFT_STATUS_LABEL[st]}
              </option>
            ))}
          </select>
        </label>
        <Btn
          disabled={pending || !dirty || readOnly}
          onClick={() =>
            run(() =>
              contentChanged
                ? saveDraft({ assessmentId, language: lang, subject, body, status })
                : setDraftStatus(current.id, status),
            )
          }
        >
          {pending ? "저장 중..." : dirty && !contentChanged ? "상태 변경" : "새 버전으로 저장"}
        </Btn>
        <Btn
          disabled={pending || readOnly}
          onClick={() => {
            if (!dirty || confirm("수정 중인 내용이 있습니다. 템플릿으로 다시 생성할까요? (현재 내용은 저장되지 않음)"))
              run(() => regenerateDraft(assessmentId, lang));
          }}
        >
          템플릿 재생성
        </Btn>
        <ReadOnlyHint />
        {msg && <span className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}

function Btn({
  children,
  onClick,
  disabled,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md px-3 py-1.5 text-sm disabled:opacity-40 ${
        primary
          ? "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
          : "border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
      }`}
    >
      {children}
    </button>
  );
}
