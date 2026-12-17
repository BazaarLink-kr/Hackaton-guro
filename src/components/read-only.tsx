"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Lock } from "lucide-react";

/**
 * 데모(보기 전용) 여부를 화면 전체 쓰기 버튼에 알리는 작은 전역 상태.
 * 레이아웃의 세션 영역(<Suspense>)에서 <ReadOnlyFlag> 가 값을 넣고, 버튼들은 useReadOnly() 로 읽는다.
 * 버튼 비활성화는 편의일 뿐 — 실제 차단은 server action 의 requireWritable() 이 한다.
 */
let readOnly = false;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function ReadOnlyFlag({ value }: { value: boolean }) {
  useEffect(() => {
    readOnly = value;
    listeners.forEach((l) => l());
    return () => {
      readOnly = false;
      listeners.forEach((l) => l());
    };
  }, [value]);
  return null;
}

export function useReadOnly(): boolean {
  return useSyncExternalStore(subscribe, () => readOnly, () => false);
}

export const READ_ONLY_TITLE = "데모 모드에서는 기능이 제한됩니다";

/**
 * 데모 계정일 때 비활성 쓰기 버튼 옆에 항상 보이는 사유 문구.
 * (title 말풍선은 휴대폰·비활성 버튼에서 보이지 않으므로 화면에 직접 표시)
 */
export function ReadOnlyHint({ className = "" }: { className?: string }) {
  const readOnly = useReadOnly();
  if (!readOnly) return null;
  return (
    <span role="note" className={`inline-flex items-center gap-1 text-xs font-medium text-violet-700 dark:text-violet-300 ${className}`}>
      <Lock aria-hidden className="size-3.5 shrink-0" />
      {READ_ONLY_TITLE}
    </span>
  );
}
