import Link from "next/link";
import { pillPrimary } from "@/components/ui";
import { segmentsHref, type SegmentFrom } from "@/lib/domain/buyer-flow";

/** 세그먼트가 하나도 없어 바이어를 등록할 수 없을 때의 안내 */
export function NoSegmentsNotice({ from }: { from: SegmentFrom }) {
  return (
    <div className="flex max-w-2xl flex-col items-start gap-3 rounded-2xl border border-dashed border-violet-300 bg-violet-50 p-6 text-sm dark:border-violet-800 dark:bg-violet-950/40">
      <div>
        <p className="font-semibold">먼저 세그먼트를 1개 이상 만들어 주세요</p>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          바이어는 반드시 세그먼트에 속해야 합니다. 세그먼트는 바이어 유형(도매·소매 등)별로 어떤 제안이 통했는지 비교하는 기준이에요.
        </p>
      </div>
      <Link href={segmentsHref(from)} className={pillPrimary}>
        세그먼트 등록하기 →
      </Link>
    </div>
  );
}

/** 세그먼트 선택 옆에 두는 작은 추가 링크 */
export function AddSegmentLink({ from }: { from: SegmentFrom }) {
  return (
    <Link href={segmentsHref(from)} className="text-xs text-zinc-500 underline-offset-2 hover:text-violet-700 hover:underline dark:hover:text-violet-300">
      원하는 세그먼트가 없나요? 세그먼트 추가
    </Link>
  );
}
