"use client";

import { useState } from "react";

/** navigator.clipboard 기반 복사 + 완료 피드백 (2초) */
export function CopyButton({
  text,
  label = "복사",
  primary = false,
}: {
  text: string;
  label?: string;
  primary?: boolean;
}) {
  const [state, setState] = useState<"idle" | "done" | "error">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      setState("error");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={`rounded-md px-3 py-1.5 text-sm ${
        primary
          ? "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
          : "border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
      }`}
    >
      {state === "done" ? "✓ 복사됨" : state === "error" ? "복사 실패" : label}
    </button>
  );
}
