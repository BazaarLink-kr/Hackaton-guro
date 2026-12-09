import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { AssessmentInput, SenderInfo } from "@/lib/domain/types";
import type { ScoreResult } from "@/lib/domain/scoring";

const assessmentInclude = {
  product: true,
  keywords: { orderBy: [{ type: "asc" }, { monthlyVolume: "desc" }] },
  drafts: { orderBy: [{ language: "asc" }, { version: "desc" }] },
} satisfies Prisma.DemandAssessmentInclude;

export type AssessmentRecord = Prisma.DemandAssessmentGetPayload<{ include: typeof assessmentInclude }>;

export function getAssessment(id: string) {
  return prisma.demandAssessment.findUnique({ where: { id }, include: assessmentInclude });
}

export function listAssessments(take = 50) {
  return prisma.demandAssessment.findMany({
    take,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      score: true,
      createdAt: true,
      product: { select: { id: true, name: true, nameJa: true, category: true } },
      _count: { select: { keywords: true } },
    },
  });
}

export function getProduct(id: string) {
  return prisma.product.findUnique({ where: { id } });
}

export function listBuyerSegments() {
  return prisma.buyerSegment.findMany({
    orderBy: [{ priority: "asc" }, { channelType: "asc" }],
    include: { buyers: { orderBy: { companyName: "asc" } } },
  });
}

export function scoreOf(record: { scoreBreakdown: Prisma.JsonValue }): ScoreResult {
  return record.scoreBreakdown as unknown as ScoreResult;
}

/** 저장된 평가를 도메인 입력값으로 복원 (재생성·재평가 프리필용) */
export function toInput(a: AssessmentRecord): AssessmentInput {
  const p = a.product;
  return {
    productId: p.id,
    product: {
      name: p.name,
      nameJa: p.nameJa,
      brand: p.brand,
      category: p.category,
      keyFunctions: p.keyFunctions,
      keyIngredients: p.keyIngredients,
      targetAge: p.targetAge,
      targetNeeds: p.targetNeeds,
    },
    korea: {
      oliveYoungRank: a.oliveYoungRank,
      rankCategory: a.rankCategory,
      reviewCount: a.reviewCount,
      rating: a.rating,
      monthlySales: a.monthlySales,
      salesHistoryNote: a.salesHistoryNote,
    },
    keywords: a.keywords.map((k) => ({
      keyword: k.keyword,
      type: k.type,
      monthlyVolume: k.monthlyVolume,
      yoyChangePct: k.yoyChangePct,
      source: k.source,
      checkedAt: k.checkedAt ? k.checkedAt.toISOString().slice(0, 10) : null,
    })),
    japan: { trendNote: a.trendNote, buyerMeritNote: a.buyerMeritNote },
    sender: a.senderInfo as unknown as SenderInfo,
  };
}

/** 언어별 최신 버전 + 이력 */
export function draftsByLanguage(a: AssessmentRecord) {
  const ko = a.drafts.filter((d) => d.language === "KO");
  const ja = a.drafts.filter((d) => d.language === "JA");
  return { KO: ko, JA: ja };
}
