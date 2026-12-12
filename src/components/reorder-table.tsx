import Link from "next/link";
import { dateOnly } from "@/lib/assessments";
import type { OrderListRecord } from "@/lib/deals";
import { REORDER_LABEL, groupReorderCycles, type ReorderStatus } from "@/lib/domain/reorder";

const TONE: Record<ReorderStatus, string> = {
  DUE: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  UPCOMING: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  OK: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  NEED_DATA: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
};

export function reorderCycles(orders: OrderListRecord[], today: string) {
  return groupReorderCycles(
    orders.map((o) => ({
      buyerId: o.outreach.buyer.id,
      productId: o.outreach.assessment.product.id,
      orderedAt: dateOnly(o.orderedAt)!,
      shippedAt: dateOnly(o.shippedAt),
      quantity: o.quantity,
      buyerName: o.outreach.buyer.companyName,
      productName: o.outreach.assessment.product.name,
      outreachId: o.outreach.id,
    })),
    today,
  );
}

/** 바이어×제품별 재발주 주기 (발주 이력에서 계산) */
export function ReorderTable({ cycles }: { cycles: ReturnType<typeof reorderCycles> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-sm">
        <thead className="text-left text-xs font-semibold text-zinc-600 dark:text-zinc-300">
          <tr>
            <th className="py-2 pr-3">바이어 × 제품</th>
            <th className="py-2 pr-3 text-right">발주</th>
            <th className="py-2 pr-3">직전 발주 · 출고</th>
            <th className="py-2 pr-3">재발주 간격</th>
            <th className="py-2 pr-3 text-right">평균 수량</th>
            <th className="py-2">예상 다음 발주</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {cycles.map(({ key, first, cycle: c }) => (
            <tr key={key} className="border-t border-zinc-100 align-top dark:border-zinc-800">
              <td className="py-2 pr-3">
                <Link href={`/outreach/${first.outreachId}`} className="font-semibold hover:underline">
                  {first.buyerName}
                </Link>
                <span className="block text-xs text-zinc-500">{first.productName}</span>
              </td>
              <td className="py-2 pr-3 text-right">{c.orderCount}건</td>
              <td className="py-2 pr-3">
                {c.lastOrderedAt}
                <span className="block text-xs text-zinc-500">{c.lastShippedAt ? `출고 ${c.lastShippedAt}` : "출고 미기록"}</span>
              </td>
              <td className="py-2 pr-3">
                {c.avgIntervalDays !== null ? (
                  <>
                    평균 {c.avgIntervalDays}일
                    <span className="block text-xs text-zinc-500">실제 {c.intervals.join(" → ")}일</span>
                  </>
                ) : (
                  <span className="text-zinc-400">재발주 이력 없음</span>
                )}
              </td>
              <td className="py-2 pr-3 text-right">
                {c.avgQuantity.toLocaleString()}개<span className="block text-xs text-zinc-500">직전 {c.lastQuantity.toLocaleString()}개</span>
              </td>
              <td className="py-2">
                <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${TONE[c.status]}`}>{REORDER_LABEL[c.status]}</span>
                {c.expectedNextAt && (
                  <span className="block text-xs text-zinc-500">
                    {c.expectedNextAt} ({c.daysUntilNext! >= 0 ? `D-${c.daysUntilNext}` : `${-c.daysUntilNext!}일 지남`})
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-zinc-500">
        예상일 = 마지막 발주일 + 평균 재발주 간격. 발주가 2건 이상일 때만 계산하며, 예상일이 14일 이내면 &lsquo;임박&rsquo;으로 표시합니다.
      </p>
    </div>
  );
}
