import "server-only";
import { prisma } from "@/lib/prisma";
import {
  assessmentScope,
  buyerScope,
  draftScope,
  orderScope,
  outreachScope,
  paymentScope,
  productScope,
  quoteScope,
  segmentScope,
} from "@/lib/org-scope";

/**
 * server action 의 소유 확인: 대상 id 가 로그인한 회사 것인지.
 * 실패하면 호출한 쪽이 NOT_FOUND_MESSAGE 로 거절한다 (다른 회사 데이터의 존재 여부를 드러내지 않음).
 */
const one = (n: number) => n === 1;
export const owns = {
  product: async (orgId: string, id: string) => one(await prisma.product.count({ where: { id, ...productScope(orgId) } })),
  buyer: async (orgId: string, id: string) => one(await prisma.buyer.count({ where: { id, ...buyerScope(orgId) } })),
  segment: async (orgId: string, id: string) => one(await prisma.buyerSegment.count({ where: { id, ...segmentScope(orgId) } })),
  assessment: async (orgId: string, id: string) =>
    one(await prisma.demandAssessment.count({ where: { id, ...assessmentScope(orgId) } })),
  draft: async (orgId: string, id: string) => one(await prisma.proposalDraft.count({ where: { id, ...draftScope(orgId) } })),
  outreach: async (orgId: string, id: string) => one(await prisma.outreachLog.count({ where: { id, ...outreachScope(orgId) } })),
  quote: async (orgId: string, id: string) => one(await prisma.quote.count({ where: { id, ...quoteScope(orgId) } })),
  order: async (orgId: string, id: string) => one(await prisma.order.count({ where: { id, ...orderScope(orgId) } })),
  payment: async (orgId: string, id: string) => one(await prisma.paymentRecord.count({ where: { id, ...paymentScope(orgId) } })),
};
