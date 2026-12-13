import type { QuoteStatus } from "@/lib/domain/deal";

/** 견적 상태 배지 색 (서버·클라이언트 공용 — "use client" 파일에서 상수를 가져오면 서버에선 값이 아니라 참조가 됨) */
export const QUOTE_TONE: Record<QuoteStatus, string> = {
  DRAFT: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  SENT: "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200",
  ACCEPTED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  REJECTED: "bg-zinc-200 text-zinc-500 line-through dark:bg-zinc-800",
};
