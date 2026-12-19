import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { PaymentBadge } from "@/components/order-editor";
import { reorderCycles } from "@/components/reorder-table";
import { StageSteps } from "@/components/stage-steps";
import { Card, DbNotice, LoadingText, PageTitle } from "@/components/ui";
import { kstDate } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { listOrders, toOrderView } from "@/lib/deals";
import { PAYMENT_LABEL, PAYMENT_STATUSES, derivePayment, formatMoney, summarizeReceivables, type PaymentStatus } from "@/lib/domain/deal";
import { CHANNEL_LABEL } from "@/lib/domain/outreach";
import { isDatabaseConfigured } from "@/lib/prisma";

type Props = PageProps<"/orders">;

export default function OrdersPage({ searchParams }: Props) {
  return (
    <>
      <StageSteps stage="deal" current="orders" />
      <PageTitle
        title="주문·입금 확인"
        desc="발주·출고·청구·입금 현황입니다. 발주와 입금은 제안 기록 상세(바이어명 클릭)에서 입력합니다."
      />
      <Suspense fallback={<LoadingText />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Orders({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();

  const sp = await searchParams;
  const filter = PAYMENT_STATUSES.find((s) => s === sp.status) as PaymentStatus | undefined;
  const today = kstDate(new Date());
  const records = await listOrders(orgId);
  const rows = records.map((r) => {
    const view = toOrderView(r);
    return { r, view, pay: derivePayment(view, today) };
  });
  const totals = summarizeReceivables(
    rows.map((x) => x.view),
    today,
  );
  const shown = filter ? rows.filter((x) => x.pay.status === filter) : rows;
  const reorderDue = reorderCycles(records, today).filter((c) => c.cycle.status === "DUE" || c.cycle.status === "UPCOMING").length;

  if (rows.length === 0) {
    return (
      <Card>
        <p className="py-6 text-center text-sm text-zinc-500">
          아직 발주 기록이 없습니다. 바이어가 발주를 확정하면{" "}
          <Link href="/" className="underline">
            홈 보낸 제안 현황
          </Link>
          에서 해당 제안의 바이어명을 눌러 발주를 추가하세요.
        </p>
      </Card>
    );
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {totals.map((t) => (
          <div key={t.currency} className="rounded-2xl border border-zinc-200 bg-panel p-5 text-sm dark:border-zinc-800">
            <p className="font-semibold">
              {t.currency} <span className="text-xs font-normal text-zinc-500">발주 {t.orders}건</span>
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-y-1">
              <dt className="text-zinc-500">청구액</dt>
              <dd className="text-right tabular-nums">{formatMoney(t.invoiced, t.currency)}</dd>
              <dt className="text-zinc-500">회수</dt>
              <dd className="text-right tabular-nums text-emerald-700 dark:text-emerald-400">{formatMoney(t.paid, t.currency)}</dd>
              <dt className="text-zinc-500">미수금</dt>
              <dd className="text-right font-semibold tabular-nums">{formatMoney(t.outstanding, t.currency)}</dd>
              <dt className="text-zinc-500">연체</dt>
              <dd className={`text-right ${t.overdue ? "font-semibold text-red-600" : ""}`}>{t.overdue}건</dd>
            </dl>
            {t.missingInvoice > 0 && <p className="mt-2 text-xs text-amber-700">청구액 미입력 {t.missingInvoice}건은 합계에서 빠짐</p>}
          </div>
        ))}
      </div>

      {reorderDue > 0 && (
        <Link
          href="/orders/reorder"
          className="flex items-center justify-between gap-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-200 dark:hover:bg-amber-900"
        >
          <span>
            재발주 예상일이 지났거나 14일 이내인 바이어×제품 <b>{reorderDue}건</b>
          </span>
          <span className="whitespace-nowrap font-medium">재발주 보기 →</span>
        </Link>
      )}

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="w-14 text-zinc-500">입금 상태</span>
        <Chip href="/orders" active={!filter}>
          전체 {rows.length}
        </Chip>
        {PAYMENT_STATUSES.map((s) => {
          const n = rows.filter((x) => x.pay.status === s).length;
          return n ? (
            <Chip key={s} href={`/orders?status=${s}`} active={filter === s}>
              {PAYMENT_LABEL[s]} {n}
            </Chip>
          ) : null;
        })}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-panel dark:border-zinc-800">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-zinc-200 text-xs font-semibold text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
            <tr>
              <th className="px-4 py-3">바이어 × 제품</th>
              <th className="px-4 py-3">발주일 · 출고일</th>
              <th className="px-4 py-3 text-right">수량</th>
              <th className="px-4 py-3 text-right">청구액</th>
              <th className="px-4 py-3 text-right">미수금</th>
              <th className="px-4 py-3">입금 예정일</th>
              <th className="px-4 py-3">상태</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ r, view, pay }) => (
              <tr key={r.id} className="border-t border-zinc-100 align-top first:border-t-0 dark:border-zinc-800">
                <td className="px-4 py-3">
                  <Link href={`/outreach/${r.outreach.id}`} className="font-semibold hover:underline">
                    {r.outreach.buyer.companyName}
                  </Link>
                  <span className="block text-xs text-zinc-500">
                    {r.outreach.assessment.product.name} · {r.outreach.buyer.segment.name} ({CHANNEL_LABEL[r.outreach.buyer.segment.channelType]})
                  </span>
                </td>
                <td className="px-4 py-3 tabular-nums">
                  {view.orderedAt}
                  <span className="block text-xs text-zinc-500">{view.shippedAt ? `출고 ${view.shippedAt}` : "미출고"}</span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{view.quantity.toLocaleString()}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatMoney(view.invoiceAmount, view.currency)}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {pay.outstanding !== null ? formatMoney(pay.outstanding, view.currency) : <span className="text-zinc-400">—</span>}
                </td>
                <td className={`px-4 py-3 tabular-nums ${pay.status === "OVERDUE" ? "font-semibold text-red-600" : ""}`}>
                  {view.dueDate ?? <span className="text-zinc-400">미입력</span>}
                </td>
                <td className="px-4 py-3">
                  <PaymentBadge status={pay.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1 ${
        active
          ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
          : "border border-zinc-300 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
      }`}
    >
      {children}
    </Link>
  );
}
