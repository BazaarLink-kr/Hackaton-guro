"use client";

import { useState, useTransition } from "react";
import { translateKoToJa } from "@/app/(app)/assessments/translate-action";
import { inputCls } from "@/components/input-styles";
import { googleTranslatePageUrl, papagoPageUrl } from "@/lib/domain/translate";

/** 일본어 제품명 입력 + [번역] (한국어 제품명 → 일본어 자동 번역, 결과는 직접 확인·수정) */
export function NameJaField({
  source,
  brand,
  value,
  onChange,
}: {
  /** 한국어 제품명 */
  source: string;
  /** 브랜드(한국어) — 제품명이 브랜드로 시작하면 나눠서 번역 */
  brand: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const ko = source.trim();

  function translate() {
    if (value.trim() && !confirm("입력된 일본어 제품명을 번역 결과로 바꿀까요?")) return;
    setStatus(null);
    startTransition(async () => {
      const res = await translateKoToJa(ko, brand);
      if (res.ok) {
        onChange(res.text);
        setStatus({ ok: true, text: "자동 번역 결과입니다. 브랜드명·제품명 표기를 확인하고 수정하세요." });
      } else setStatus({ ok: false, text: res.error });
    });
  }

  return (
    <div className="flex flex-col gap-1 text-sm">
      <label htmlFor="nameJa" className="font-medium">
        일본어 제품명
      </label>
      <div className="flex gap-2">
        <input
          id="nameJa"
          className={`${inputCls} min-w-0 flex-1`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={translate}
          disabled={!ko || pending}
          title={ko ? "한국어 제품명을 일본어로 번역" : "제품명을 먼저 입력하세요"}
          className="shrink-0 rounded-md border border-violet-300 px-3 text-sm font-medium text-violet-700 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950"
        >
          {pending ? "번역 중…" : "번역"}
        </button>
      </div>
      {status ? (
        <span className={`text-xs ${status.ok ? "text-emerald-600" : "text-red-600"}`}>
          {status.text}
          {!status.ok && ko && (
            <>
              {" "}
              직접 확인:{" "}
              <a href={googleTranslatePageUrl(ko)} target="_blank" rel="noopener noreferrer" className="underline">
                Google 번역
              </a>{" "}
              ·{" "}
              <a href={papagoPageUrl(ko)} target="_blank" rel="noopener noreferrer" className="underline">
                Papago
              </a>
            </>
          )}
        </span>
      ) : (
        <span className="text-xs text-zinc-500">일본어 제안서에 사용 · [번역]으로 제품명을 자동 번역</span>
      )}
    </div>
  );
}
