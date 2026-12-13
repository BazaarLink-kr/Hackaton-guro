import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { OrderView } from "@/components/order-editor";
import { dateOnly } from "@/lib/assessments";
import { detectEvidence, type InsightRow } from "@/lib/domain/insights";
import { selectAppealKeywords } from "@/lib/domain/keywords";
import { orderScope, outreachScope, quoteScope } from "@/lib/org-scope";

const num = (d: Prisma.Decimal | null) => (d === null ? null : Number(d));

const orderInclude = { payments: { orderBy: { receivedAt: "asc" } } } satisfies Prisma.OrderInclude;
type OrderRecord = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

export function toOrderView(o: OrderRecord): OrderView {
  return {
    id: o.id,
    quoteId: o.quoteId,
    quantity: o.quantity,
    unitPrice: num(o.unitPrice),
    currency: o.currency,
    orderedAt: dateOnly(o.orderedAt)!,
    shippedAt: dateOnly(o.shippedAt),
    invoiceAmount: num(o.invoiceAmount),
    invoicedAt: dateOnly(o.invoicedAt),
    dueDate: dateOnly(o.dueDate),
    note: o.note,
    receipts: o.payments.map((p) => ({ id: p.id, amount: Number(p.amount), receivedAt: dateOnly(p.receivedAt)!, note: p.note })),
  };
}

/** 제안 기록 상세: 반응 + 견적 + 발주·입금 */
export function getOutreachDeal(orgId: string, id: string) {
  return prisma.outreachLog.findFirst({
    where: { id, ...outreachScope(orgId) },
    include: {
      buyer: { include: { segment: true } },
      assessment: { select: { id: true, version: true, product: { select: { id: true, name: true } } } },
      quotes: { orderBy: { createdAt: "desc" } },
      orders: { orderBy: [{ orderedAt: "desc" }, { createdAt: "desc" }], include: orderInclude },
    },
  });
}

/** 전체 발주 (수주·회수 화면, 재발주 주기 계산) */
export function listOrders(orgId: string) {
  return prisma.order.findMany({
    where: orderScope(orgId),
    orderBy: [{ orderedAt: "desc" }, { createdAt: "desc" }],
    include: {
      ...orderInclude,
      outreach: {
        select: {
          id: true,
          buyer: { select: { id: true, companyName: true, segment: { select: { name: true, channelType: true, priority: true } } } },
          assessment: { select: { product: { select: { id: true, name: true } } } },
        },
      },
    },
  });
}
export type OrderListRecord = Awaited<ReturnType<typeof listOrders>>[number];

/** 전체 견적 (3단계 ① 견적 화면) */
export function listQuotes(orgId: string) {
  return prisma.quote.findMany({
    where: quoteScope(orgId),
    orderBy: [{ updatedAt: "desc" }],
    include: {
      _count: { select: { orders: true } },
      outreach: {
        select: {
          id: true,
          buyer: { select: { companyName: true, segment: { select: { name: true } } } },
          assessment: { select: { product: { select: { name: true } } } },
        },
      },
    },
  });
}

/** 성과 검증: 제안 기록 + 세그먼트 + 평가 스냅샷(근거) + 견적·발주 수 → InsightRow */
export async function insightSource(orgId: string): Promise<InsightRow[]> {
  const [logs, orders] = await Promise.all([
    prisma.outreachLog.findMany({
      where: outreachScope(orgId),
      select: {
        sendStatus: true,
        replyStatus: true,
        responseType: true,
        buyerId: true,
        buyer: { select: { segment: { select: { channelType: true, priority: true } } } },
        assessment: {
          select: {
            productId: true,
            score: true,
            oliveYoungRank: true,
            reviewCount: true,
            rating: true,
            monthlySales: true,
            salesHistoryNote: true,
            newsLine: true,
            keywords: {
              select: { keyword: true, monthlyVolume: true, yoyChangePct: true, source: true, checkedAt: true, appealFlag: true },
            },
          },
        },
        _count: { select: { quotes: true, orders: true } },
      },
    }),
    prisma.order.findMany({ where: orderScope(orgId), select: { outreach: { select: { buyerId: true, assessment: { select: { productId: true } } } } } }),
  ]);

  // 바이어×제품별 발주 수 (다른 제안 기록으로 들어온 재발주도 포함)
  const pairOrders = new Map<string, number>();
  for (const o of orders) {
    const k = `${o.outreach.buyerId}:${o.outreach.assessment.productId}`;
    pairOrders.set(k, (pairOrders.get(k) ?? 0) + 1);
  }

  return logs.map((l) => {
    const a = l.assessment;
    const appeal = selectAppealKeywords(a.keywords.map((k) => ({ ...k, checkedAt: dateOnly(k.checkedAt) })));
    return {
      sendStatus: l.sendStatus,
      replyStatus: l.replyStatus,
      responseType: l.responseType,
      channelType: l.buyer.segment.channelType,
      priority: l.buyer.segment.priority,
      evidence: detectEvidence({ ...a, appealKeywordCount: appeal.rows.length }),
      score: a.score,
      quoteCount: l._count.quotes,
      orderCount: l._count.orders,
      reordered: l._count.orders > 0 && (pairOrders.get(`${l.buyerId}:${a.productId}`) ?? 0) >= 2,
    };
  });
}
