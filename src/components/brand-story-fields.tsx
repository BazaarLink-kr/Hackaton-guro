"use client";

import { useState, useTransition } from "react";
import { translateKoToJa } from "@/app/(app)/assessments/translate-action";
import { inputCls } from "@/components/input-styles";
import { STORY_ITEMS, STORY_MAX, storyClaimWarnings, type StoryKey } from "@/lib/domain/brand-story";

type Values = Record<StoryKey | `${StoryKey}Ja`, string>;

const translateBtnCls =
  "shrink-0 rounded-md border border-violet-300 px-3 text-sm font-medium text-violet-700 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950";

function Counter({ value, max }: { value: string; max: number }) {
  const n = value.trim().length;
  return <span className={`tabular-nums ${n > max ? "font-medium text-red-600" : "text-zinc-400"}`}>{`${n}/${max}`}</span>;
}

/** 브랜드 스토리 한 항목: 한국어 한 줄 + 일본어 한 줄 [번역] + 과장 표현 주의 */
function StoryItem({
  item,
  ko,
  ja,
  onKo,
  onJa,
}: {
  item: (typeof STORY_ITEMS)[number];
  ko: string;
  ja: string;
  onKo: (v: string) => void;
  onJa: (v: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const warnings = storyClaimWarnings(`${ko} ${ja}`);

  function translate() {
    if (ja.trim() && !confirm("입력된 일본어 문장을 번역 결과로 바꿀까요?")) return;
    setStatus(null);
    startTransition(async () => {
      const res = await translateKoToJa(ko.trim(), null);
      if (res.ok) {
        onJa(res.text.slice(0, STORY_MAX.ja));
        setStatus({ ok: true, text: "자동 번역 결과입니다. 표현을 확인하고 다듬어 주세요." });
      } else setStatus({ ok: false, text: res.error });
    });
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-zinc-200 p-3 text-sm dark:border-zinc-800">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={item.key} className="font-medium">
          {item.label}
        </label>
        <Counter value={ko} max={STORY_MAX.ko} />
      </div>
      <input
        id={item.key}
        className={inputCls}
        value={ko}
        maxLength={STORY_MAX.ko}
        placeholder={item.placeholder}
        onChange={(e) => onKo(e.target.value)}
      />
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={`${item.key}Ja`} className="text-xs text-zinc-500">
          일본어 (제안서 발송본)
        </label>
        <Counter value={ja} max={STORY_MAX.ja} />
      </div>
      <div className="flex gap-2">
        <input
          id={`${item.key}Ja`}
          className={`${inputCls} min-w-0 flex-1`}
          value={ja}
          maxLength={STORY_MAX.ja}
          onChange={(e) => onJa(e.target.value)}
        />
        <button
          type="button"
          onClick={translate}
          disabled={!ko.trim() || pending}
          title={ko.trim() ? "한국어 문장을 일본어로 번역" : "한국어 문장을 먼저 입력하세요"}
          className={translateBtnCls}
        >
          {pending ? "번역 중…" : "번역"}
        </button>
      </div>
      {status && <span className={`text-xs ${status.ok ? "text-emerald-600" : "text-red-600"}`}>{status.text}</span>}
      {warnings.length > 0 && (
        <p role="note" className="rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          「{warnings.join("」「")}」 표현이 있습니다. 수상·임상·순위·수치는 검증 자료가 있는 내용만 적어 주세요.
        </p>
      )}
    </div>
  );
}

/** 제품등록 화면의 「브랜드 스토리 (선택)」 — 제안서 하단에 항목당 한 줄로 들어간다 */
export function BrandStoryFields({ values, onChange }: { values: Values; onChange: (key: keyof Values, value: string) => void }) {
  return (
    <div className="flex flex-col gap-3">
      {STORY_ITEMS.map((item) => (
        <StoryItem
          key={item.key}
          item={item}
          ko={values[item.key]}
          ja={values[`${item.key}Ja`]}
          onKo={(v) => onChange(item.key, v)}
          onJa={(v) => onChange(`${item.key}Ja`, v)}
        />
      ))}
    </div>
  );
}
