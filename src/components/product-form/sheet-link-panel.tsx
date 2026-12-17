"use client";

import { useState, useTransition } from "react";
import { ExternalLink } from "lucide-react";
import { regenerateSheetToken } from "@/app/(app)/products/actions";
import { CopyButton } from "@/components/copy-button";
import { READ_ONLY_TITLE, ReadOnlyHint, useReadOnly } from "@/components/read-only";

/**
 * 바이어용 제품 시트 링크. 제안 초안을 만들 때 본문에 자동으로 들어가고, 여기서 미리 보거나 복사할 수 있다.
 * 새로 발급하면 이전 링크(이미 보낸 메일 속 링크 포함)는 열리지 않는다.
 */
export function SheetLinkPanel({ productId, url }: { productId: string; url: string | null }) {
  const readOnly = useReadOnly();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function regenerate() {
    if (url && !confirm("새 링크를 발급하면 이전 링크(이미 보낸 메일 속 링크 포함)는 더 이상 열리지 않습니다. 계속할까요?")) return;
    startTransition(async () => {
      const r = await regenerateSheetToken(productId);
      setMessage(r.ok ? (r.message ?? null) : r.errors.join(" "));
    });
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-panel p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div>
        <h2 className="font-semibold">바이어용 제품 시트</h2>
        <p className="text-xs text-zinc-500">
          이미지·성분표를 담은 일본어 페이지입니다. 제안 초안 본문에 링크가 자동으로 들어갑니다. 링크를 받은 사람만 볼 수 있고 검색에는 나오지 않습니다.
        </p>
      </div>
      {url && <p className="truncate rounded-md bg-zinc-100 px-3 py-2 font-mono text-xs dark:bg-zinc-800">{url}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {url && (
          <>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              시트 미리보기 <ExternalLink className="size-3.5" aria-hidden />
            </a>
            <CopyButton text={url} label="링크 복사" />
          </>
        )}
        <button
          type="button"
          onClick={regenerate}
          disabled={pending || readOnly}
          title={readOnly ? READ_ONLY_TITLE : undefined}
          className="rounded-md px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800"
        >
          {pending ? "발급 중..." : url ? "링크 새로 발급" : "시트 링크 만들기"}
        </button>
        <ReadOnlyHint />
      </div>
      {message && <p className="text-sm text-zinc-600 dark:text-zinc-400">{message}</p>}
    </section>
  );
}
