"use client";

import { useState, useTransition } from "react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import { saveSegment } from "@/app/(app)/buyers/actions";
import { inputCls } from "@/components/input-styles";
import { CHANNEL_LABEL, CHANNEL_TYPES, PRIORITIES, type ChannelType, type Priority } from "@/lib/domain/outreach";

export type SegmentRow = {
  id: string;
  name: string;
  channelType: ChannelType;
  priority: Priority;
  categoryPreference: string | null;
  description: string | null;
  targetFitNote: string | null;
  buyerCount: number;
};

type Values = {
  name: string;
  channelType: ChannelType | "";
  priority: Priority | "";
  categoryPreference: string;
  description: string;
  targetFitNote: string;
};

const toValues = (s?: SegmentRow): Values => ({
  name: s?.name ?? "",
  channelType: s?.channelType ?? "",
  priority: s?.priority ?? "",
  categoryPreference: s?.categoryPreference ?? "",
  description: s?.description ?? "",
  targetFitNote: s?.targetFitNote ?? "",
});

/** 세그먼트 목록 + 행 단위 수정 + 신규 등록 */
export function SegmentEditor({ segments, startNew = false }: { segments: SegmentRow[]; startNew?: boolean }) {
  const [editing, setEditing] = useState<string | "new" | null>(startNew ? "new" : null);

  return (
    <div className="flex flex-col gap-3">
      {segments.map((s) =>
        editing === s.id ? (
          <SegmentForm key={s.id} segment={s} onDone={() => setEditing(null)} />
        ) : (
          <div key={s.id} className="rounded-2xl border border-zinc-200 bg-panel p-4 text-sm dark:border-zinc-800">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">
                  <span className="mr-1.5 rounded bg-zinc-200 px-1.5 text-xs font-bold dark:bg-zinc-800">{s.priority}</span>
                  {s.name}
                  <span className="ml-2 text-xs font-normal text-zinc-500">
                    {CHANNEL_LABEL[s.channelType]} · 바이어 {s.buyerCount}명
                  </span>
                </p>
                {s.description && <p className="mt-1 text-zinc-600 dark:text-zinc-400">{s.description}</p>}
              </div>
              <button
                type="button"
                onClick={() => setEditing(s.id)}
                className="rounded-md border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                수정
              </button>
            </div>
            <dl className="mt-2 grid gap-1 text-xs sm:grid-cols-[110px_1fr]">
              <dt className="text-zinc-500">카테고리 선호</dt>
              <dd className={s.categoryPreference ? "" : "text-zinc-400"}>{s.categoryPreference ?? "미입력"}</dd>
              <dt className="text-zinc-500">타겟 적합도 메모</dt>
              <dd className={s.targetFitNote ? "whitespace-pre-line" : "text-zinc-400"}>{s.targetFitNote ?? "미입력"}</dd>
            </dl>
          </div>
        ),
      )}

      {editing === "new" ? (
        <SegmentForm onDone={() => setEditing(null)} />
      ) : (
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="self-start rounded-full border border-dashed border-zinc-400 px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          + 세그먼트 추가
        </button>
      )}
    </div>
  );
}

function SegmentForm({ segment, onDone }: { segment?: SegmentRow; onDone: () => void }) {
  const [v, setV] = useState<Values>(() => toValues(segment));
  const [errors, setErrors] = useState<string[]>([]);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const set = (k: keyof Values) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));

  return (
    <form
      className="flex flex-col gap-3 rounded-2xl border border-violet-300 bg-panel p-4 text-sm dark:border-violet-800"
      onSubmit={(e) => {
        e.preventDefault();
        setErrors([]);
        startTransition(async () => {
          const r = await saveSegment(segment?.id ?? null, {
            ...v,
            channelType: v.channelType as ChannelType,
            priority: v.priority as Priority,
          });
          if (r.ok) onDone();
          else setErrors(r.errors);
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_200px_120px]">
        <label className="flex flex-col gap-1">
          <span className="font-medium">이름 *</span>
          <input className={inputCls} value={v.name} onChange={set("name")} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">채널 유형 *</span>
          <select className={inputCls} value={v.channelType} onChange={set("channelType")}>
            <option value="">선택</option>
            {CHANNEL_TYPES.map((c) => (
              <option key={c} value={c}>
                {CHANNEL_LABEL[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">우선순위 *</span>
          <select className={inputCls} value={v.priority} onChange={set("priority")}>
            <option value="">선택</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="font-medium">카테고리 선호</span>
        <input className={inputCls} value={v.categoryPreference} onChange={set("categoryPreference")} placeholder="예: 기능성 스킨케어, 리뷰·랭킹 강한 제품" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium">설명</span>
        <input className={inputCls} value={v.description} onChange={set("description")} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium">타겟 적합도 메모</span>
        <textarea
          className={inputCls}
          rows={2}
          value={v.targetFitNote}
          onChange={set("targetFitNote")}
          placeholder="예: 더마·성분 중심 제품, 한국 리뷰 수가 많은 제품에 반응이 좋음"
        />
        <span className="text-xs text-zinc-500">카테고리 선호·적합도 메모의 단어(스킨케어·기능성·리뷰·화제 등)로 평가 화면의 추천 바이어 순서가 정해집니다.</span>
      </label>
      {errors.length > 0 && (
        <ul className="rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-950 dark:text-red-300">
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
          className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-white dark:text-zinc-900"
        >
          {pending ? "저장 중..." : segment ? "수정 저장" : "세그먼트 등록"}
        </button>
        <button type="button" onClick={onDone} className="rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700">
          취소
        </button>
        <ReadOnlyHint />
      </div>
    </form>
  );
}
