"use client";

import { useMemo, useState, useTransition } from "react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import Link from "next/link";
import { updateOutreach } from "@/app/(app)/outreach/actions";
import {
  CHANNEL_LABEL,
  FOLLOW_UP_LABEL,
  FOLLOW_UP_STATUSES,
  REPLY_LABEL,
  REPLY_STATUSES,
  SEND_LABEL,
  SEND_STATUSES,
  type ChannelType,
  type FollowUpStatus,
  type ReplyStatus,
  type SendStatus,
  OUTREACH_STAGES,
  RESPONSE_LABEL,
  RESPONSE_TYPES,
  STAGE_LABEL,
  deriveOutreachStage,
  isActionDue,
  type OutreachStage,
  type ResponseType,
} from "@/lib/domain/outreach";
import { COMPLIANCE_LABEL, type ComplianceStatus } from "@/lib/domain/compliance";
import { FOLLOW_UP_HINT, REPLY_HINT, SEND_HINT, legendHint } from "@/lib/domain/hints";
import { InfoTip } from "@/components/ui";

const SEND_LEGEND = legendHint(SEND_STATUSES, SEND_LABEL, SEND_HINT);
const REPLY_LEGEND = legendHint(REPLY_STATUSES, REPLY_LABEL, REPLY_HINT);
const FOLLOW_UP_LEGEND = legendHint(FOLLOW_UP_STATUSES, FOLLOW_UP_LABEL, FOLLOW_UP_HINT);
const HeadTip = ({ label, tip }: { label: string; tip: string }) => (
  <span className="inline-flex items-center gap-1">
    {label} <InfoTip text={tip} />
  </span>
);

const COMPLIANCE_TEXT: Record<ComplianceStatus, string> = {
  PENDING: "text-zinc-500",
  NEEDS_REVIEW: "text-amber-600",
  CLEAR: "text-emerald-600",
};

export type OutreachRow = {
  id: string;
  buyerName: string;
  segmentName: string;
  channelType: ChannelType;
  productName: string;
  /** 제품 성분·표기·규제 점검 전체 상태 */
  complianceStatus: ComplianceStatus;
  assessmentId: string;
  subject: string;
  koVersion: number | null;
  jaVersion: number | null;
  sendStatus: SendStatus;
  sentAt: string | null;
  replyStatus: ReplyStatus;
  /** IMAP으로 자동 기록된 회신 (없으면 null) */
  reply: { at: string; from: string | null; subject: string | null; snippet: string | null } | null;
  followUpStatus: FollowUpStatus | null;
  responseType: ResponseType | null;
  /** YYYY-MM-DD */
  nextActionDate: string | null;
  isFollowUp: boolean;
};

const RESPONSE_TONE: Record<ResponseType | "NONE", string> = {
  NONE: "text-zinc-500",
  INTERESTED: "text-emerald-600 font-medium",
  SAMPLE_REQUESTED: "text-violet-700 font-medium",
  DECLINED: "text-zinc-500 line-through",
  NO_RESPONSE: "text-red-600",
};

const REPLY_TONE: Record<ReplyStatus, string> = {
  UNKNOWN: "text-zinc-500",
  NO_REPLY: "text-red-600",
  WAITING: "text-amber-600",
  REPLIED: "text-emerald-600",
};
const FOLLOW_TONE: Record<FollowUpStatus | "NONE", string> = {
  NONE: "text-zinc-500",
  NEEDED: "text-violet-700 font-medium",
  DONE: "text-emerald-600",
  ON_HOLD: "text-zinc-500",
  NEEDS_INFO: "text-amber-600",
};

type ReplyFilter = ReplyStatus | "ALL";
type FollowFilter = FollowUpStatus | "NONE" | "ALL";
type StageFilter = OutreachStage | "DUE" | "ALL";

/**
 * 제안 상황 Summary: 대상 바이어, 초안 제목·버전, 발송 상태, 회신 여부, 신규 제안 필요 여부.
 * 1단계는 실제 발송 없이 상태를 수동 기록한다.
 */
export function OutreachSummaryTable({
  rows,
  showFilters = true,
  showProduct = true,
  today = "",
}: {
  rows: OutreachRow[];
  showFilters?: boolean;
  showProduct?: boolean;
  /** KST 오늘(YYYY-MM-DD) — 다음 액션 일자 경과 강조용, 비우면 강조 안 함 */
  today?: string;
}) {
  const [stage, setStage] = useState<StageFilter>("ALL");
  const [reply, setReply] = useState<ReplyFilter>("ALL");
  const [follow, setFollow] = useState<FollowFilter>("ALL");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const readOnly = useReadOnly();
  const [, startTransition] = useTransition();

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (stage === "ALL" ||
            (stage === "DUE" ? !!today && isActionDue(r, today) : deriveOutreachStage(r) === stage)) &&
          (reply === "ALL" || r.replyStatus === reply) &&
          (follow === "ALL" || (r.followUpStatus ?? "NONE") === follow),
      ),
    [rows, stage, reply, follow, today],
  );

  function update(id: string, patch: Record<string, string | null>) {
    setPendingId(id);
    setError(null);
    startTransition(async () => {
      const res = await updateOutreach({ id, ...patch });
      if (!res.ok) setError(res.errors.join(" "));
      setPendingId(null);
    });
  }

  if (rows.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        아직 제안 기록이 없습니다. 평가 상세 화면의 &lsquo;제안 기록&rsquo;에서 바이어를 선택해 기록하거나, 바이어 매칭에서 제안을
        작성하세요.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {showFilters && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <FilterSelect
            label="단계"
            value={stage}
            onChange={(v) => setStage(v as StageFilter)}
            options={[
              ["ALL", "전체"],
              ...OUTREACH_STAGES.map((s) => [s, STAGE_LABEL[s]] as const),
              ...(today ? ([["DUE", "오늘까지 액션 예정"]] as const) : []),
            ]}
          />
          <FilterSelect
            label="회신"
            value={reply}
            onChange={(v) => setReply(v as ReplyFilter)}
            options={[["ALL", "전체"], ...REPLY_STATUSES.map((s) => [s, REPLY_LABEL[s]] as const)]}
          />
          <FilterSelect
            label="신규 제안"
            value={follow}
            onChange={(v) => setFollow(v as FollowFilter)}
            options={[
              ["ALL", "전체"],
              ...FOLLOW_UP_STATUSES.map((s) => [s, FOLLOW_UP_LABEL[s]] as const),
              ["NONE", "미정"],
            ]}
          />
          <span className="text-xs text-zinc-500">
            {filtered.length} / {rows.length}건
          </span>
          {error && <span className="text-xs text-red-600">{error}</span>}
        </div>
      )}
      <ReadOnlyHint />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1040px] text-sm">
          <thead className="text-left text-xs font-semibold text-zinc-600 dark:text-zinc-300">
            <tr>
              <th className="py-2">대상 바이어</th>
              <th className="py-2">제안 (초안 제목 · 버전)</th>
              <th className="py-2"><HeadTip label="발송 상태" tip={SEND_LEGEND} /></th>
              <th className="py-2"><HeadTip label="회신" tip={REPLY_LEGEND} /></th>
              <th className="py-2"><HeadTip label="반응 · 다음 액션" tip="바이어 회신 내용(관심·샘플 요청·거절)과 다음에 할 일·기한을 적습니다." /></th>
              <th className="py-2"><HeadTip label="신규 제안" tip={FOLLOW_UP_LEGEND} /></th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr
                key={r.id}
                className={`border-t border-zinc-100 align-top dark:border-zinc-800 ${pendingId === r.id ? "opacity-50" : ""}`}
              >
                <td className="py-2.5 pr-3">
                  <Link href={`/outreach/${r.id}`} className="font-semibold hover:underline" title="견적·발주·회수 관리">
                    {r.buyerName}
                  </Link>
                  <span className="block text-xs text-zinc-500">
                    {r.segmentName} · {CHANNEL_LABEL[r.channelType]}
                  </span>
                </td>
                <td className="py-2.5 pr-3">
                  <Link href={`/assessments/${r.assessmentId}`} className="line-clamp-1 hover:underline">
                    {r.isFollowUp && <span className="mr-1 text-xs text-violet-600">[신규]</span>}
                    {r.subject}
                  </Link>
                  <span className="block text-xs text-zinc-500">
                    {showProduct && `${r.productName} · `}KO {r.koVersion ? `v${r.koVersion}` : "—"} / JA{" "}
                    {r.jaVersion ? `v${r.jaVersion}` : "—"} ·{" "}
                    <span className={COMPLIANCE_TEXT[r.complianceStatus]} title="성분·표기·규제 점검">
                      규제 {COMPLIANCE_LABEL[r.complianceStatus]}
                    </span>
                  </span>
                </td>
                <td className="py-2.5 pr-3">
                  <StatusSelect
                    value={r.sendStatus}
                    options={SEND_STATUSES.map((s) => [s, SEND_LABEL[s]] as const)}
                    onChange={(v) => update(r.id, { sendStatus: v })}
                    className={r.sendStatus === "SENT" ? "text-sky-700 dark:text-sky-400" : "text-zinc-500"}
                  />
                  {r.sentAt && <span className="block text-xs text-zinc-500">{r.sentAt}</span>}
                </td>
                <td className="py-2.5 pr-3">
                  <StatusSelect
                    value={r.replyStatus}
                    options={REPLY_STATUSES.map((s) => [s, REPLY_LABEL[s]] as const)}
                    onChange={(v) => update(r.id, { replyStatus: v })}
                    className={REPLY_TONE[r.replyStatus]}
                  />
                  {r.reply && r.replyStatus === "REPLIED" && (
                    <details className="mt-0.5 max-w-[220px] text-xs text-zinc-500">
                      <summary className="cursor-pointer whitespace-nowrap">{r.reply.at} 메일 수신</summary>
                      <div className="mt-1 whitespace-pre-wrap rounded-md bg-zinc-50 p-2 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                        {r.reply.subject && <p className="mb-1 font-medium">{r.reply.subject}</p>}
                        {r.reply.snippet || "(본문 미리보기 없음)"}
                        {r.reply.from && <p className="mt-1 text-zinc-400">{r.reply.from}</p>}
                      </div>
                    </details>
                  )}
                </td>
                <td className="py-2.5 pr-3">
                  <StatusSelect
                    value={r.responseType ?? ""}
                    options={[["", "미분류"], ...RESPONSE_TYPES.map((s) => [s, RESPONSE_LABEL[s]] as const)]}
                    onChange={(v) => update(r.id, { responseType: v || null })}
                    className={RESPONSE_TONE[r.responseType ?? "NONE"]}
                  />
                  <input
                    type="date"
                    disabled={readOnly}
                    aria-label="다음 액션 일자"
                    defaultValue={r.nextActionDate ?? ""}
                    key={r.nextActionDate ?? ""}
                    onBlur={(e) => {
                      if (e.target.value !== (r.nextActionDate ?? "")) update(r.id, { nextActionDate: e.target.value || null });
                    }}
                    className={`block rounded-md border border-transparent bg-transparent text-xs hover:border-zinc-300 dark:hover:border-zinc-700 ${
                      today && isActionDue(r, today) ? "font-semibold text-red-600" : "text-zinc-500"
                    }`}
                  />
                </td>
                <td className="py-2.5 pr-3">
                  <StatusSelect
                    value={r.followUpStatus ?? ""}
                    options={[["", "미정"], ...FOLLOW_UP_STATUSES.map((s) => [s, FOLLOW_UP_LABEL[s]] as const)]}
                    onChange={(v) => update(r.id, { followUpStatus: v || null })}
                    className={FOLLOW_TONE[r.followUpStatus ?? "NONE"]}
                  />
                </td>
                <td className="py-2.5 text-right">
                  <Link
                    href={`/proposals/new?parentId=${r.id}`}
                    className="whitespace-nowrap rounded-md border border-violet-300 px-2 py-1 text-xs text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950"
                  >
                    신규 제안 작성
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatusSelect({
  value,
  options,
  onChange,
  className = "",
}: {
  value: string;
  options: readonly (readonly [string, string])[];
  onChange: (v: string) => void;
  className?: string;
}) {
  const readOnly = useReadOnly();
  return (
    <select
      value={value}
      disabled={readOnly}
      title={readOnly ? READ_ONLY_TITLE : undefined}
      onChange={(e) => onChange(e.target.value)}
      className={`rounded-md border border-transparent bg-transparent py-0.5 text-sm hover:border-zinc-300 dark:hover:border-zinc-700 ${className}`}
    >
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly (readonly [string, string])[];
}) {
  return (
    <label className="flex items-center gap-1.5">
      <span className="text-zinc-500">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-950"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}
