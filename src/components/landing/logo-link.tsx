"use client";

import Link from "next/link";
import type { ReactNode } from "react";

/**
 * 안내 상단 로고. 같은 안내를 보고 있어도 누르면 첫 화면(소개)으로 올라간다.
 * (같은 주소로 이동하면 Next 가 스크롤을 그대로 두므로 직접 맨 위로 올린다. 로그인 상태면 / 가 홈이라 그대로 이동)
 */
export function LogoLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={className} onClick={() => window.scrollTo({ top: 0 })}>
      {children}
    </Link>
  );
}
