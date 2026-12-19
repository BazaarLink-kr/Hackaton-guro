import Link from "next/link";
import { pillPrimary } from "@/components/ui";
import type { PoolNotice } from "@/lib/domain/buyer-flow";

/**
 * 소개 대기 안내 — 판매자는 바이어를 찾으려고 오므로, 연결 가능한 바이어 풀 상태를 먼저 보여 준다.
 * 숫자만 보여 주고 바이어 정보는 연결 전까지 노출하지 않는다.
 */
export function PoolNoticeCard({ notice, large = false, footer }: { notice: PoolNotice; large?: boolean; footer?: React.ReactNode }) {
  return (
    <section
      className={`flex flex-col gap-3 rounded-2xl border border-violet-200 bg-violet-50 text-sm dark:border-violet-800 dark:bg-violet-950/40 ${
        large ? "items-start p-6" : "px-5 py-4"
      }`}
    >
      {large && <p className="text-base font-semibold">아직 연결된 바이어가 없어요</p>}
      <p className={notice.kind === "pool" ? "font-medium text-violet-900 dark:text-violet-100" : "text-zinc-700 dark:text-zinc-300"}>{notice.text}</p>
      {notice.kind === "no-product" && (
        <Link href="/products/new" className={`${pillPrimary} self-start`}>
          제품등록 →
        </Link>
      )}
      {footer && <div className="text-xs text-zinc-500">{footer}</div>}
    </section>
  );
}
