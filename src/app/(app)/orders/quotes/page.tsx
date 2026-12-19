import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { QUOTE_TONE } from "@/components/deal-tones";
import { StageSteps } from "@/components/stage-steps";
import { Card, DbNotice, LoadingText, PageTitle } from "@/components/ui";
import { dateOnly, kstDate } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { listQuotes } from "@/lib/deals";
import { QUOTE_LABEL, QUOTE_STATUSES, formatMoney, type QuoteStatus } from "@/lib/domain/deal";
import { QUOTE_HINT } from "@/lib/domain/hints";
import { isDatabaseConfigured } from "@/lib/prisma";

type Props = PageProps<"/orders/quotes">;

export default function QuotesPage({ searchParams }: Props) {
  return (
    <>
      <StageSteps stage="deal" current="quotes" />
      <PageTitle
        title="견적"
        desc="바이어에게 제시한 공급 단가·MOQ·리드타임·거래 조건을 한눈에 봅니다. 견적 추가·수정은 제안 기록 상세(바이어명 클릭)에서 합니다."
      />
      <Suspense fallback={<LoadingText />}>
        <Quotes searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const dash = <span className="text-zinc-400">미입력</span>;

async function Quotes({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
  const sp = await searchParams;
  const filter = QUOTE_STATUSES.find((s) => s === sp.status) as QuoteStatus | undefined;
  const today = kstDate(new Date());
  const quotes = await listQuotes(orgId);

  if (quotes.length === 0) {
    return (
      <Card>
        <p className="py-6 text-center text-sm text-zinc-500">
          아직 견적이 없습니다. 바이어가 관심을 보이면{" "}
          <Link href="/proposals" className="underline">
            제안
          </Link>{" "}
          목록에서 해당 제안 기록을 열어 견적을 추가하세요.
        </p>
      </Card>
    );
  }

  const shown = filter ? quotes.filter((q) => q.status === filter) : quotes;
  const open = quotes.filter((q) => q.status === "SENT").length;
  const accepted = quotes.filter((q) => q.status === "ACCEPTED");
  const converted = accepted.filter((q) => q._count.orders > 0).length;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="전체 견적" value={quotes.length} />
        <Stat label="제시 후 응답 대기" value={open} />
        <Stat label="수락" value={accepted.length} />
        <Stat label="수락 → 발주 연결" value={converted} hint={accepted.length ? `수락 ${accepted.length}건 중` : undefined} />
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="w-14 text-zinc-500">견적 상태</span>
        <Chip href="/orders/quotes" active={!filter}>
          전체 {quotes.length}
        </Chip>
        {QUOTE_STATUSES.map((s) => {
          const n = quotes.filter((q) => q.status === s).length;
          return n ? (
            <Chip key={s} href={`/orders/quotes?status=${s}`} active={filter === s}>
              {QUOTE_LABEL[s]} {n}
            </Chip>
          ) : null;
        })}
      </div>

      <div className="relative overflow-x-auto rounded-2xl border border-zinc-200 bg-panel dark:border-zinc-800">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-zinc-200 text-xs font-semibold whitespace-nowrap text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
            <tr>
              <th className="px-4 py-3">바이어 × 제품</th>
              <th className="px-4 py-3 text-right">공급 단가</th>
              <th className="px-4 py-3 text-right">MOQ</th>
              <th className="px-4 py-3 text-right">리드타임</th>
              <th className="px-4 py-3">거래 조건</th>
              <th className="px-4 py-3">유효기한</th>
              <th className="px-4 py-3">상태</th>
              <th className="px-4 py-3 text-right">발주</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((q) => {
              const validUntil = dateOnly(q.validUntil);
              // 제시 중인데 기한이 지난 견적만 경고 (수락·거절·작성 중은 제외)
              const expired = q.status === "SENT" && validUntil !== null && validUntil < today;
              return (
                <tr key={q.id} className="border-t border-zinc-100 align-top first:border-t-0 dark:border-zinc-800">
                  <td className="px-4 py-3">
                    <Link href={`/outreach/${q.outreach.id}`} className="font-semibold hover:underline">
                      {q.outreach.buyer.companyName}
                    </Link>
                    <span className="block text-xs text-zinc-500">
                      {q.outreach.assessment.product.name} · {q.outreach.buyer.segment.name}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{q.unitPrice !== null ? formatMoney(Number(q.unitPrice), q.currency) : dash}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{q.moq !== null ? `${q.moq.toLocaleString()}개` : dash}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{q.leadTimeDays !== null ? `${q.leadTimeDays}일` : dash}</td>
                  <td className="px-4 py-3">{q.incoterms ?? dash}</td>
                  <td className={`px-4 py-3 tabular-nums ${expired ? "font-semibold text-red-600" : ""}`}>
                    {validUntil ?? dash}
                    {expired && <span className="block text-xs font-normal">기한 지남</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span title={QUOTE_HINT[q.status]} className={`cursor-help rounded px-1.5 py-0.5 text-xs font-medium ${QUOTE_TONE[q.status]}`}>
                      {QUOTE_LABEL[q.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {q._count.orders ? (
                      <Link href="/orders" className="hover:underline">
                        {q._count.orders}건
                      </Link>
                    ) : (
                      <span className="text-zinc-400">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-panel p-4 dark:border-zinc-800">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-zinc-500">{hint}</p>}
    </div>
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
