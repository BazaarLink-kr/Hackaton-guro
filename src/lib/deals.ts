import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { OrderView } from "@/components/order-editor";
import { dateOnly } from "@/lib/assessments";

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
export function getOutreachDeal(id: string) {
  return prisma.outreachLog.findUnique({
    where: { id },
    include: {
      buyer: { include: { segment: true } },
      assessment: { select: { id: true, version: true, product: { select: { id: true, name: true } } } },
      quotes: { orderBy: { createdAt: "desc" } },
      orders: { orderBy: [{ orderedAt: "desc" }, { createdAt: "desc" }], include: orderInclude },
    },
  });
}

/** 전체 발주 (수주·회수 화면, 재발주 주기 계산) */
export function listOrders() {
  return prisma.order.findMany({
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
