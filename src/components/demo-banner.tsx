import Link from "next/link";
import { Eye } from "lucide-react";
import { ReadOnlyFlag } from "@/components/read-only";
import { getSessionContext } from "@/lib/auth";

/** 데모 회사 세션: 보기 전용 안내 배너 + 쓰기 버튼 비활성화 신호 (세션을 읽으므로 <Suspense> 안에서 렌더) */
export async function DemoBanner() {
  const { isDemo } = await getSessionContext();
  return (
    <>
      <ReadOnlyFlag value={isDemo} />
      {isDemo && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2.5 text-sm text-violet-900 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-200"
        >
          <Eye aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
          <span>데모 모드에서는 기능이 제한됩니다 (보기 전용).</span>
          <Link href="/signup" className="font-semibold underline underline-offset-2">
            가입하고 직접 써 보기
          </Link>
        </div>
      )}
    </>
  );
}
