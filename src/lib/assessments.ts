import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { AssessmentInput, SenderInfo } from "@/lib/domain/types";
import type { ScoreResult } from "@/lib/domain/scoring";
import type { ChannelType, Priority } from "@/lib/domain/outreach";
import type { OutreachRow } from "@/components/outreach-summary-table";
import { fmtDate } from "@/components/ui";
import { summarizeCompliance } from "@/lib/domain/compliance";

const assessmentInclude = {
  product: { include: { complianceChecks: true } },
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
      scoreBreakdown: true,
      product: { select: { id: true, name: true, nameJa: true, brand: true, category: true } },
      _count: { select: { keywords: true, outreaches: true } },
    },
  });
}

export function getProduct(id: string) {
  return prisma.product.findUnique({ where: { id } });
}

export function listSegments() {
  return prisma.buyerSegment.findMany({
    orderBy: [{ priority: "asc" }, { channelType: "asc" }, { name: "asc" }],
    select: { id: true, name: true, channelType: true, priority: true },
  });
}

/** CSV 일괄 등록 시 중복 확인용 회사명 목록 */
export async function listBuyerNames() {
  const rows = await prisma.buyer.findMany({ select: { companyName: true } });
  return rows.map((r) => r.companyName);
}

/** 세그먼트별 바이어 (채널·우선순위 필터) */
export function listBuyerSegments(filter: { channel?: ChannelType; priority?: Priority } = {}) {
  return prisma.buyerSegment.findMany({
    where: { channelType: filter.channel, priority: filter.priority },
    orderBy: [{ priority: "asc" }, { channelType: "asc" }, { name: "asc" }],
    include: {
      buyers: {
        orderBy: { companyName: "asc" },
        include: { _count: { select: { outreaches: true } } },
      },
    },
  });
}

export function listBuyers() {
  return prisma.buyer.findMany({
    orderBy: [{ segment: { priority: "asc" } }, { companyName: "asc" }],
    select: {
      id: true,
      companyName: true,
      email: true,
      segment: { select: { name: true, priority: true, categoryPreference: true, targetFitNote: true } },
    },
  });
}

/** 이 제품(모든 평가 차수)으로 이미 제안 기록이 있는 바이어 */
export async function proposedBuyerIds(productId: string) {
  const rows = await prisma.outreachLog.findMany({
    where: { assessment: { productId } },
    select: { buyerId: true },
    distinct: ["buyerId"],
  });
  return rows.map((r) => r.buyerId);
}

export function getBuyer(id: string) {
  return prisma.buyer.findUnique({ where: { id }, include: { segment: true } });
}

// ───────── 제안 현황 ─────────

const outreachInclude = {
  buyer: { select: { id: true, companyName: true, segment: { select: { name: true, channelType: true, priority: true } } } },
  assessment: {
    select: {
      id: true,
      productId: true,
      product: { select: { name: true, complianceChecks: { select: { item: true, status: true } } } },
    },
  },
} satisfies Prisma.OutreachLogInclude;

export type OutreachRecord = Prisma.OutreachLogGetPayload<{ include: typeof outreachInclude }>;

export function listOutreaches(where: Prisma.OutreachLogWhereInput = {}, take = 100) {
  return prisma.outreachLog.findMany({ where, take, orderBy: { updatedAt: "desc" }, include: outreachInclude });
}

export function getOutreach(id: string) {
  return prisma.outreachLog.findUnique({ where: { id }, include: outreachInclude });
}

/** 홈 KPI 원천 데이터 (전체 기준) */
export async function kpiSource() {
  const [scores, outreaches] = await Promise.all([
    prisma.demandAssessment.findMany({ select: { score: true } }),
    prisma.outreachLog.findMany({
      select: { sendStatus: true, replyStatus: true, followUpStatus: true, responseType: true, nextActionDate: true },
    }),
  ]);
  return {
    scores: scores.map((s) => s.score),
    outreaches: outreaches.map((o) => ({ ...o, nextActionDate: dateOnly(o.nextActionDate) })),
  };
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
      targetGender: p.targetGender,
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
      yahooWebHits: k.yahooWebHits,
      yahooShoppingHits: k.yahooShoppingHits,
      appealFlag: k.appealFlag,
      yahooCheckedAt: k.yahooCheckedAt ? k.yahooCheckedAt.toISOString() : null,
    })),
    japan: {
      trendNote: a.trendNote,
      buyerMeritNote: a.buyerMeritNote,
      newsLine: a.newsLine,
      newsSource: a.newsSource,
      newsDate: a.newsDate,
    },
    sender: a.senderInfo as unknown as SenderInfo,
  };
}

/** 언어별 최신 버전 + 이력 */
export function draftsByLanguage(a: AssessmentRecord) {
  const ko = a.drafts.filter((d) => d.language === "KO");
  const ja = a.drafts.filter((d) => d.language === "JA");
  return { KO: ko, JA: ja };
}

/** 서버 레코드 → 클라이언트 테이블 행 (직렬화 가능한 값만) */
export function toOutreachRow(o: OutreachRecord): OutreachRow {
  return {
    id: o.id,
    buyerName: o.buyer.companyName,
    segmentName: o.buyer.segment.name,
    channelType: o.buyer.segment.channelType,
    productName: o.assessment.product.name,
    complianceStatus: summarizeCompliance(o.assessment.product.complianceChecks).status,
    assessmentId: o.assessmentId,
    subject: o.subject,
    koVersion: o.koVersion,
    jaVersion: o.jaVersion,
    sendStatus: o.sendStatus,
    sentAt: o.sentAt ? fmtDate(o.sentAt) : null,
    replyStatus: o.replyStatus,
    reply: o.repliedAt
      ? { at: fmtDate(o.repliedAt), from: o.replyFrom, subject: o.replySubject, snippet: o.replySnippet }
      : null,
    followUpStatus: o.followUpStatus,
    responseType: o.responseType,
    nextActionDate: dateOnly(o.nextActionDate),
    isFollowUp: o.parentId !== null,
  };
}

/** @db.Date 컬럼 → YYYY-MM-DD (UTC 자정으로 저장됨) */
export const dateOnly = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

/** KST 기준 YYYY-MM-DD */
export const kstDate = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

/** 홈 기간별 탭 차트용: 최근 91일간 평가·제안 기록 생성일 (KST 날짜) */
export async function activitySource() {
  const now = new Date();
  const since = new Date(now.getTime() - 91 * 86_400_000);
  const [a, o] = await Promise.all([
    prisma.demandAssessment.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.outreachLog.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
  ]);
  return {
    today: kstDate(now),
    assessmentDates: a.map((x) => kstDate(x.createdAt)),
    outreachDates: o.map((x) => kstDate(x.createdAt)),
  };
}

/** 1단계 제품 목록 — 제품별 최신 평가(없으면 null)와 제안 기록 수 */
export async function listProductsWithLatest() {
  const [products, outreaches] = await Promise.all([
    prisma.product.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        assessments: {
          orderBy: { version: "desc" },
          take: 1,
          select: { id: true, version: true, score: true, createdAt: true, scoreBreakdown: true },
        },
      },
    }),
    prisma.outreachLog.findMany({ select: { assessment: { select: { productId: true } } } }),
  ]);
  const outreachCount = new Map<string, number>();
  for (const o of outreaches) outreachCount.set(o.assessment.productId, (outreachCount.get(o.assessment.productId) ?? 0) + 1);

  return products.map(({ assessments, ...p }) => {
    const a = assessments[0];
    return {
      product: p,
      latest: a
        ? { id: a.id, version: a.version, score: a.score, createdAt: a.createdAt, missing: scoreOf(a).missing?.length ?? 0 }
        : null,
      outreachCount: outreachCount.get(p.id) ?? 0,
    };
  });
}
export type ProductListItem = Awaited<ReturnType<typeof listProductsWithLatest>>[number];

/** 제안·시장성 검증의 기준: 제품의 최신 평가 */
export function latestAssessmentId(productId: string) {
  return prisma.demandAssessment
    .findFirst({ where: { productId }, orderBy: { version: "desc" }, select: { id: true } })
    .then((a) => a?.id ?? null);
}

/** 발신자 정보 이어받기: 이 제품의 직전 평가 → 전체 직전 평가 → 빈 값 */
export async function inheritedSender(productId: string | null): Promise<SenderInfo> {
  const pick = async (where: Prisma.DemandAssessmentWhereInput) =>
    (await prisma.demandAssessment.findFirst({ where, orderBy: { createdAt: "desc" }, select: { senderInfo: true } }))?.senderInfo;
  const s = (productId ? await pick({ productId }) : null) ?? (await pick({}));
  return (s as unknown as SenderInfo) ?? { company: null, name: null, title: null, email: null, phone: null, website: null };
}

/** 평가의 언어별 다음 초안 버전 */
export async function nextDraftVersion(assessmentId: string, language: "KO" | "JA", db: Pick<typeof prisma, "proposalDraft"> = prisma) {
  const latest = await db.proposalDraft.findFirst({
    where: { assessmentId, language },
    orderBy: { version: "desc" },
    select: { version: true },
  });
  return (latest?.version ?? 0) + 1;
}

/** 홈 단계 카드용 원자료: 제품(검증·제안 여부), 바이어 제안 수, 세그먼트 수, 견적 상태 */
export async function stageSource() {
  const [products, buyers, segmentCount, quotes] = await Promise.all([
    listProductsWithLatest(),
    prisma.buyer.findMany({ select: { _count: { select: { outreaches: true } } } }),
    prisma.buyerSegment.count(),
    prisma.quote.findMany({ select: { status: true, validUntil: true } }),
  ]);
  return {
    products: products.map((p) => ({ assessed: p.latest !== null, outreachCount: p.outreachCount })),
    buyers: buyers.map((b) => ({ outreachCount: b._count.outreaches })),
    segmentCount,
    quotes: quotes.map((q) => ({ status: q.status, validUntil: dateOnly(q.validUntil) })),
  };
}
