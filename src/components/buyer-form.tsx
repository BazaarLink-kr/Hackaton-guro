"use client";

import { useState, useTransition } from "react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import Link from "next/link";
import { saveBuyer } from "@/app/(app)/buyers/actions";
import { inputCls } from "@/components/input-styles";
import { AddSegmentLink } from "@/components/segment-links";
import type { BuyerFormInput, ChannelType, Priority } from "@/lib/domain/outreach";
import { groupSegmentsByChannel } from "@/lib/domain/buyer-flow";

type Segment = { id: string; name: string; channelType: ChannelType; priority: Priority };
type Values = Required<{ [K in keyof BuyerFormInput]: string }>;

const FIELDS: { key: keyof Values; label: string; hint?: string }[] = [
  { key: "companyName", label: "회사명 *" },
  { key: "companyNameJa", label: "회사명 (일본어)" },
  { key: "contactName", label: "담당자" },
  { key: "email", label: "이메일" },
  { key: "website", label: "웹사이트" },
  { key: "region", label: "지역", hint: "예: 東京" },
  { key: "source", label: "확보 경로 (출처)", hint: "예: 전시회 상담회, 유통 이력 역추적" },
];

/** 바이어 등록·수정 */
export function BuyerForm({
  id,
  segments,
  initial,
}: {
  id: string | null;
  segments: Segment[];
  initial?: Partial<Record<keyof Values, string | null>>;
}) {
  const [v, setV] = useState<Values>(() => ({
    companyName: initial?.companyName ?? "",
    companyNameJa: initial?.companyNameJa ?? "",
    segmentId: initial?.segmentId ?? "",
    contactName: initial?.contactName ?? "",
    email: initial?.email ?? "",
    website: initial?.website ?? "",
    region: initial?.region ?? "",
    source: initial?.source ?? "",
    notes: initial?.notes ?? "",
  }));
  const [errors, setErrors] = useState<string[]>([]);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const set = (k: keyof Values) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));

  return (
    <form
      className="flex max-w-2xl flex-col gap-4 rounded-2xl border border-zinc-200 bg-panel p-6 dark:border-zinc-800 dark:bg-zinc-900"
      onSubmit={(e) => {
        e.preventDefault();
        setErrors([]);
        startTransition(async () => {
          const r = await saveBuyer(id, v);
          if (r && !r.ok) setErrors(r.errors);
        });
      }}
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">바이어 유형 *</span>
        <select className={inputCls} value={v.segmentId} onChange={set("segmentId")}>
          <option value="">선택</option>
          {groupSegmentsByChannel(segments).map((g) => (
            <optgroup key={g.channel} label={g.label}>
              {g.segments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <span className="flex flex-wrap items-center gap-x-3 text-xs text-zinc-500">
          가장 가까운 유형을 고르세요. 나중에 바꿀 수 있어요.
          {id === null && <AddSegmentLink from="new" />}
        </span>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <label key={f.key} className="flex flex-col gap-1 text-sm">
            <span className="font-medium">{f.label}</span>
            <input className={inputCls} value={v[f.key]} onChange={set(f.key)} />
            {f.hint && <span className="text-xs text-zinc-500">{f.hint}</span>}
          </label>
        ))}
      </div>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">메모</span>
        <textarea className={inputCls} rows={3} value={v.notes} onChange={set("notes")} />
      </label>

      {errors.length > 0 && (
        <ul className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {errors.map((e) => (
            <li key={e}>・{e}</li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={pending || readOnly}
          title={readOnly ? READ_ONLY_TITLE : undefined}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-white dark:text-zinc-900"
        >
          {pending ? "저장 중..." : id ? "수정 저장" : "바이어 등록"}
        </button>
        <Link href="/buyers" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700">
          취소
        </Link>
        <ReadOnlyHint />
      </div>
    </form>
  );
}
