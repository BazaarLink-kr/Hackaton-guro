"use client";

import Link from "next/link";
import { Inbox, LogOut, UserRound } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";

/**
 * 사이드바 하단 계정 표시. 펼친 사이드바: 회사명·이메일·로그아웃 / 아이콘 레일(부모 data-compact=true): 아이콘만.
 */
export function AccountBox({ orgName, email, isDemo, isAdmin = false }: { orgName: string; email: string; isDemo: boolean; isAdmin?: boolean }) {
  const who = `${orgName}${isDemo ? " (보기 전용)" : ""} · ${email}`;
  return (
    <div className="flex items-center gap-2 group-data-[compact=true]:flex-col">
      <span
        title={who}
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
      >
        <UserRound aria-hidden className="size-4" strokeWidth={1.75} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col leading-tight group-data-[compact=true]:hidden">
        <span className="truncate text-sm font-medium">
          {orgName}
          {isDemo && <span className="ml-1 text-[11px] font-normal text-violet-600 dark:text-violet-400">보기 전용</span>}
        </span>
        <span className="truncate text-[11px] text-zinc-500">{email}</span>
      </span>
      {isAdmin && (
        <Link
          href="/admin/inbox"
          aria-label="접수함"
          title="접수함"
          className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-200/50 hover:text-zinc-950 dark:hover:bg-zinc-800/60 dark:hover:text-white"
        >
          <Inbox aria-hidden className="size-4" strokeWidth={1.75} />
        </Link>
      )}
      <form action={signOut}>
        <button
          type="submit"
          aria-label="로그아웃"
          title="로그아웃"
          className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-200/50 hover:text-zinc-950 dark:hover:bg-zinc-800/60 dark:hover:text-white"
        >
          <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
        </button>
      </form>
    </div>
  );
}
