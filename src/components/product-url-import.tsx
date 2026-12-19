"use client";

import { useState, useTransition } from "react";
import { Link2 } from "lucide-react";
import { extractProductFromUrl, type ExtractResult } from "@/app/(app)/assessments/extract-action";
import { inputCls } from "@/components/input-styles";
import type { FormState } from "@/lib/form-state";

// URL에서 채우는 텍스트 필드 (성별은 페이지에서 추정하지 않고 직접 고름, 브랜드 스토리는 직접 작성)
type ProductFields = Pick<
  FormState["product"],
  "name" | "nameJa" | "brand" | "category" | "keyFunctions" | "keyIngredients" | "targetAge" | "targetNeeds"
>;
type Extracted = Extract<ExtractResult, { ok: true }>;

const LABEL: Record<keyof ProductFields, string> = {
  name: "제품명",
  nameJa: "일본어 제품명",
  brand: "브랜드",
  category: "카테고리",
  keyFunctions: "핵심 기능",
  keyIngredients: "주요 성분",
  targetAge: "주 타겟 연령대",
  targetNeeds: "고객의 고민",
};
const KEYS = Object.keys(LABEL) as (keyof ProductFields)[];

/**
 * 제품 상세 페이지 URL → 제품 정보 필드 자동 채움.
 * 페이지에서 찾은 값만 덮어쓰고(빈 값은 기존 입력 유지), 저장은 사용자가 확인 후 직접 한다.
 */
export function ProductUrlImport({ onApply }: { onApply: (values: Partial<ProductFields>) => void }) {
  const [url, setUrl] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ filled: (keyof ProductFields)[]; data: Extracted } | null>(null);

  const run = () =>
    startTransition(async () => {
      setError(null);
      setResult(null);
      const r = await extractProductFromUrl(url);
      if (!r.ok) return setError(r.error);
      const values: Partial<ProductFields> = {};
      for (const k of KEYS) if (r.product[k]?.trim()) values[k] = r.product[k].trim();
      onApply(values);
      setResult({ filled: Object.keys(values) as (keyof ProductFields)[], data: r });
    });

  const empty = result ? KEYS.filter((k) => !result.filled.includes(k)) : [];

  return (
    <div className="rounded-xl border border-dashed border-violet-300 bg-violet-50/50 p-4 dark:border-violet-800 dark:bg-violet-950/30">
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <Link2 className="size-4 text-violet-600" /> 제품 페이지에서 불러오기
      </p>
      <p className="mt-0.5 text-xs text-zinc-500">
        제품을 등록해 둔 상세 페이지 URL을 넣으면 제품명·브랜드·카테고리와, 페이지에 나온 주요 성분·기능(일본어 용어로 변환)을
        채웁니다. 페이지에 있는 내용만 쓰며 일본어 제품명·고객의 고민은 직접 넣어 주세요. 저장 전에 꼭 확인·수정하세요.
      </p>
      {/* 바깥 평가 폼 안에 있으므로 form 대신 div + Enter 처리 */}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="url"
          inputMode="url"
          placeholder="https://www.example.com/product/123"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault(); // 바깥 폼 제출 방지
              if (!pending && url.trim()) run();
            }
          }}
          className={inputCls + " flex-1"}
          aria-label="제품 페이지 URL"
        />
        <button
          type="button"
          onClick={run}
          disabled={pending || !url.trim()}
          className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
        >
          {pending ? "불러오는 중…" : "불러오기"}
        </button>
      </div>
      {pending && <p className="mt-2 text-xs text-zinc-500">페이지를 읽고 있습니다…</p>}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {result && (
        <div role="status" className="mt-3 flex flex-col gap-1.5 text-sm">
          <p className="text-emerald-700 dark:text-emerald-400">
            {result.filled.length > 0
              ? `${result.filled.map((k) => LABEL[k]).join(", ")} 항목을 채웠습니다.`
              : "페이지에서 채울 수 있는 항목을 찾지 못했습니다."}
          </p>
          {empty.length > 0 && <p className="text-xs text-zinc-500">페이지에서 확인되지 않아 비워 둔 항목: {empty.map((k) => LABEL[k]).join(", ")}</p>}
          {result.data.warnings.map((w) => (
            <p key={w} className="text-xs text-amber-700 dark:text-amber-400">
              {w}
            </p>
          ))}
          {result.data.product.evidence.length > 0 && (
            <details className="text-xs text-zinc-600 dark:text-zinc-400">
              <summary className="cursor-pointer font-semibold">추출 근거 보기</summary>
              <ul className="mt-1.5 flex flex-col gap-1">
                {result.data.product.evidence.map((ev, i) => (
                  <li key={i}>
                    <b className="font-semibold">{LABEL[ev.field as keyof ProductFields] ?? ev.field}</b>
                    {ev.translated && <span className="ml-1 rounded bg-sky-100 px-1 text-sky-800 dark:bg-sky-900 dark:text-sky-200">일본어 용어 변환</span>}
                    <span className="ml-1">“{ev.source}”</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
