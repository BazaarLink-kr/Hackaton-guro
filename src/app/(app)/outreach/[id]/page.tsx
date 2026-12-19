import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { OrderEditor } from "@/components/order-editor";
import { QuoteEditor } from "@/components/quote-editor";
import { Card, DbNotice, LoadingText, fmtDate } from "@/components/ui";
import { dateOnly, kstDate } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { getOutreachDeal, toOrderView } from "@/lib/deals";
import { QUOTE_LABEL, formatMoney } from "@/lib/domain/deal";
import { CHANNEL_LABEL, REPLY_LABEL, RESPONSE_LABEL, STAGE_LABEL, deriveOutreachStage } from "@/lib/domain/outreach";
import { isDatabaseConfigured } from "@/lib/prisma";

export default function OutreachPage({ params }: PageProps<"/outreach/[id]">) {
  return (
    <Suspense fallback={<LoadingText />}>
      <OutreachDetail params={params} />
    </Suspense>
  );
}

async function OutreachDetail({ params }: Pick<PageProps<"/outreach/[id]">, "params">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
  const { id } = await params;
  const o = await getOutreachDeal(orgId, id);
  if (!o) notFound();

  const stage = deriveOutreachStage(o);
  const nextAction = dateOnly(o.nextActionDate);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-zinc-500">
            {o.buyer.segment.name} · {CHANNEL_LABEL[o.buyer.segment.channelType]} · 우선순위 {o.buyer.segment.priority}
          </p>
          <h1 className="text-[28px] font-bold tracking-tight">
            {o.buyer.companyName}
            <span className="ml-2 text-base font-normal text-zinc-500">× {o.assessment.product.name}</span>
          </h1>
        </div>
        <Link
          href={`/assessments/${o.assessment.id}`}
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          평가 v{o.assessment.version} · 초안 보기
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Card title="제안·반응">
          <dl className="grid grid-cols-[96px_1fr] gap-y-2 text-sm">
            <dt className="text-zinc-500">단계</dt>
            <dd className="font-medium">{STAGE_LABEL[stage]}</dd>
            <dt className="text-zinc-500">제목</dt>
            <dd>{o.subject}</dd>
            <dt className="text-zinc-500">초안 버전</dt>
            <dd>
              KO {o.koVersion ? `v${o.koVersion}` : "—"} / JA {o.jaVersion ? `v${o.jaVersion}` : "—"}
            </dd>
            <dt className="text-zinc-500">발송</dt>
            <dd>{o.sentAt ? fmtDate(o.sentAt) : "미발송"}</dd>
            <dt className="text-zinc-500">회신</dt>
            <dd>
              {REPLY_LABEL[o.replyStatus]}
              {o.repliedAt && <span className="text-xs text-zinc-500"> · {fmtDate(o.repliedAt)}</span>}
            </dd>
            <dt className="text-zinc-500">반응</dt>
            <dd>{o.responseType ? RESPONSE_LABEL[o.responseType] : <span className="text-zinc-400">미분류</span>}</dd>
            <dt className="text-zinc-500">다음 액션</dt>
            <dd>{nextAction ?? <span className="text-zinc-400">미정</span>}</dd>
          </dl>
          {o.replySnippet && (
            <p className="mt-3 whitespace-pre-wrap rounded-md bg-zinc-50 p-2 text-xs text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
              {o.replySnippet}
            </p>
          )}
          <p className="mt-3 text-xs text-zinc-500">상태는 홈의 &lsquo;보낸 제안 현황&rsquo; 표에서 바꿀 수 있어요.</p>
        </Card>

        <div className="flex flex-col gap-6">
          <Card title={`견적·거래 조건 (${o.quotes.length})`} subtitle="수요 검증 이후 단계 — 입력한 조건만 기록합니다.">
            <QuoteEditor
              outreachId={o.id}
              quotes={o.quotes.map((q) => ({
                id: q.id,
                unitPrice: q.unitPrice === null ? null : Number(q.unitPrice),
                currency: q.currency,
                moq: q.moq,
                leadTimeDays: q.leadTimeDays,
                incoterms: q.incoterms,
                validUntil: dateOnly(q.validUntil),
                status: q.status,
                note: q.note,
                updatedAt: fmtDate(q.updatedAt),
              }))}
            />
          </Card>

          <Card
            title={`발주·대금 회수 (${o.orders.length})`}
            subtitle="입금 상태는 청구액·입금 기록·입금 예정일로 자동 판정합니다."
          >
            <OrderEditor
              outreachId={o.id}
              today={kstDate(new Date())}
              orders={o.orders.map(toOrderView)}
              quotes={o.quotes.map((q) => ({
                id: q.id,
                unitPrice: q.unitPrice === null ? null : Number(q.unitPrice),
                currency: q.currency,
                label: `${QUOTE_LABEL[q.status]} · ${q.unitPrice === null ? "단가 미입력" : formatMoney(Number(q.unitPrice), q.currency)}${
                  q.moq !== null ? ` · MOQ ${q.moq}` : ""
                }`,
              }))}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
