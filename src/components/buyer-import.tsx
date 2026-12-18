"use client";

import { useMemo, useState, useTransition } from "react";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";
import Link from "next/link";
import { importBuyers, type ImportMode, type ImportResult } from "@/app/(app)/buyers/actions";
import { pillPrimary, pillSecondary } from "@/components/ui";
import { AddSegmentLink } from "@/components/segment-links";
import { BUYER_CSV_COLUMNS, BUYER_IMPORT_LIMIT, buyerCsvTemplate, decodeCsvBytes, parseBuyerCsv } from "@/lib/domain/buyer-csv";

type Segment = { id: string; name: string };

/** CSV 일괄 등록: 템플릿 다운로드 → 파일 선택 → 행별 검증 미리보기 → 등록 */
export function BuyerImport({ segments, existingNames }: { segments: Segment[]; existingNames: string[] }) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [mode, setMode] = useState<ImportMode>("skip");
  const [result, setResult] = useState<ImportResult | null>(null);
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();

  const parsed = useMemo(
    () => (text === null ? null : parseBuyerCsv(text, segments, existingNames)),
    [text, segments, existingNames],
  );
  const rows = parsed?.ok ? parsed.rows : [];
  const invalid = rows.filter((r) => r.errors.length > 0).length;
  const existing = rows.filter((r) => r.errors.length === 0 && r.existing).length;
  const fresh = rows.length - invalid - existing;
  const willImport = fresh + (mode === "overwrite" ? existing : 0);

  const downloadTemplate = () => {
    const blob = new Blob(["﻿" + buyerCsvTemplate(segments[0]?.name)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: "buyers-template.csv" });
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (file: File | undefined) => {
    setResult(null);
    if (!file) return;
    setFileName(file.name);
    setText(decodeCsvBytes(await file.arrayBuffer()));
  };

  const submit = () =>
    startTransition(async () => {
      if (text === null) return;
      const r = await importBuyers(text, mode);
      setResult(r);
      if (r.ok) {
        setText(null);
        setFileName(null);
      }
    });

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-2xl border border-zinc-200 bg-panel p-6 dark:border-zinc-800">
        <h2 className="text-base font-semibold">1. 템플릿 준비</h2>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          첫 행은 헤더입니다. <b className="font-medium">회사명</b>과 <b className="font-medium">세그먼트</b>는 필수이며, 세그먼트는
          아래 이름 중 하나와 정확히 같아야 합니다. 최대 {BUYER_IMPORT_LIMIT}행, UTF-8 또는 Excel(CSV) 한글 인코딩을 지원합니다.
        </p>
        <p className="mt-3 text-xs text-zinc-500">열: {BUYER_CSV_COLUMNS.map((c) => c.headers[0]).join(" · ")}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {segments.map((s) => (
            <span key={s.id} className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {s.name}
            </span>
          ))}
          <AddSegmentLink from="import" />
        </div>
        <button type="button" onClick={downloadTemplate} className={pillSecondary + " mt-4"}>
          템플릿 CSV 내려받기
        </button>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-panel p-6 dark:border-zinc-800">
        <h2 className="text-base font-semibold">2. 파일 업로드</h2>
        <label className="mt-3 flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed border-zinc-300 px-6 py-8 text-center text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900">
          <span className="font-medium">{fileName ?? "CSV 파일 선택"}</span>
          <span className="text-xs text-zinc-500">클릭해서 .csv 파일을 고르세요</span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => {
              void onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>

        {parsed && !parsed.ok && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {parsed.error}
          </p>
        )}
        {parsed?.ok && parsed.unknownHeaders.length > 0 && (
          <p className="mt-3 text-xs text-zinc-500">무시되는 열: {parsed.unknownHeaders.join(", ")}</p>
        )}
      </section>

      {parsed?.ok && (
        <section className="rounded-2xl border border-zinc-200 bg-panel p-6 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">3. 미리보기 및 등록</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              전체 {rows.length} · 신규 {fresh} · 기존 회사 {existing} · <span className={invalid ? "text-red-600" : ""}>오류 {invalid}</span>
            </p>
          </div>

          {existing > 0 && (
            <fieldset className="mt-3 flex flex-wrap gap-4 text-sm">
              <legend className="sr-only">이미 등록된 회사 처리</legend>
              {(
                [
                  ["skip", "이미 있는 회사는 건너뛰기"],
                  ["overwrite", "이미 있는 회사는 덮어쓰기"],
                ] as const
              ).map(([v, label]) => (
                <label key={v} className="flex items-center gap-1.5">
                  <input type="radio" name="mode" checked={mode === v} onChange={() => setMode(v)} />
                  {label}
                </label>
              ))}
            </fieldset>
          )}

          <div className="mt-4 max-h-[420px] overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-zinc-50 text-xs font-semibold text-zinc-600 dark:text-zinc-300 dark:bg-zinc-900">
                <tr>
                  <th className="px-3 py-2">행</th>
                  <th className="px-3 py-2">회사명</th>
                  <th className="px-3 py-2">세그먼트</th>
                  <th className="px-3 py-2">담당자</th>
                  <th className="px-3 py-2">이메일</th>
                  <th className="px-3 py-2">상태</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.line} className="border-t border-zinc-100 align-top dark:border-zinc-800">
                    <td className="px-3 py-2 tabular-nums text-zinc-500">{r.line}</td>
                    <td className="px-3 py-2">
                      {r.values.companyName || "—"}
                      {r.values.companyNameJa && <span className="block text-xs text-zinc-500">{r.values.companyNameJa}</span>}
                    </td>
                    <td className="px-3 py-2">{r.values.segment || "—"}</td>
                    <td className="px-3 py-2">{r.values.contactName || "—"}</td>
                    <td className="px-3 py-2">{r.values.email || "—"}</td>
                    <td className="px-3 py-2">
                      {r.errors.length > 0 ? (
                        <span className="text-red-600">{r.errors.join(" ")}</span>
                      ) : r.existing ? (
                        <span className="text-amber-700 dark:text-amber-400">{mode === "overwrite" ? "덮어쓰기" : "건너뜀 (이미 있음)"}</span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400">신규 등록</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" disabled={pending || willImport === 0 || readOnly} title={readOnly ? READ_ONLY_TITLE : undefined} onClick={submit} className={pillPrimary + " disabled:opacity-50"}>
              {pending ? "등록 중…" : `${willImport}건 등록`}
            </button>
            {invalid > 0 && <span className="text-xs text-zinc-500">오류 행은 제외하고 등록합니다.</span>}
            <ReadOnlyHint />
          </div>
        </section>
      )}

      {result && (
        <div
          role="status"
          className={
            "rounded-2xl border p-5 text-sm " +
            (result.ok
              ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950"
              : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300")
          }
        >
          {result.ok ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                신규 {result.created}건 · 덮어쓰기 {result.updated}건 · 건너뜀 {result.skipped}건 · 오류 제외 {result.invalid}건
              </span>
              <Link href="/buyers" className={pillSecondary}>
                바이어 목록 보기
              </Link>
            </div>
          ) : (
            result.errors.join(" ")
          )}
        </div>
      )}
    </div>
  );
}
