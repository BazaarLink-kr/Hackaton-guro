import type { Prisma } from "@/generated/prisma/client";

/**
 * 회사(조직) 범위 조건. 모든 조회·소유 확인은 이 조건을 where 에 섞어 쓴다.
 * 소유 루트는 Product · Buyer · BuyerSegment 3곳 — 나머지는 연결을 따라 회사가 정해진다.
 */
export const productScope = (orgId: string) => ({ organizationId: orgId }) satisfies Prisma.ProductWhereInput;
export const buyerScope = (orgId: string) => ({ organizationId: orgId }) satisfies Prisma.BuyerWhereInput;
export const segmentScope = (orgId: string) => ({ organizationId: orgId }) satisfies Prisma.BuyerSegmentWhereInput;

export const assessmentScope = (orgId: string) =>
  ({ product: productScope(orgId) }) satisfies Prisma.DemandAssessmentWhereInput;
export const draftScope = (orgId: string) => ({ assessment: assessmentScope(orgId) }) satisfies Prisma.ProposalDraftWhereInput;

/** 제안 기록은 바이어와 평가(제품)를 함께 가리키므로 양쪽 모두 같은 회사여야 한다 */
export const outreachScope = (orgId: string) =>
  ({ buyer: buyerScope(orgId), assessment: assessmentScope(orgId) }) satisfies Prisma.OutreachLogWhereInput;
export const quoteScope = (orgId: string) => ({ outreach: outreachScope(orgId) }) satisfies Prisma.QuoteWhereInput;
export const orderScope = (orgId: string) => ({ outreach: outreachScope(orgId) }) satisfies Prisma.OrderWhereInput;
export const paymentScope = (orgId: string) => ({ order: orderScope(orgId) }) satisfies Prisma.PaymentRecordWhereInput;
export const complianceScope = (orgId: string) => ({ product: productScope(orgId) }) satisfies Prisma.ComplianceCheckWhereInput;
