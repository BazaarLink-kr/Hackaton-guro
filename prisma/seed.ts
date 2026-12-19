import { config } from "dotenv";

// prisma 클라이언트가 env를 읽기 전에 로드되도록 먼저 실행한 뒤 동적 import
config({ path: [".env.local", ".env"], quiet: true });

/**
 * 기본 세그먼트 + [예시] 바이어 + [예시] 평가 1건.
 * 예시 데이터는 모두 실제 수치가 아님을 명시한다 (spec §7: 과장·허위 수치 금지).
 * 여러 번 실행해도 중복 생성되지 않음.
 */
async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { assessmentSchema } = await import("../src/lib/domain/types");
  const { scoreAssessment } = await import("../src/lib/domain/scoring");
  const { generateKo } = await import("../src/lib/domain/proposal-ko");
  const { generateJa } = await import("../src/lib/domain/proposal-ja");
  const { DEFAULT_SEGMENTS } = await import("../src/lib/domain/default-segments");

  try {
    // ── 세그먼트 ──
    const segments = DEFAULT_SEGMENTS;

    // 예시 데이터는 모두 데모 회사(보기 전용) 소유
    const organizationId = "org_demo";
    await prisma.organization.upsert({
      where: { id: organizationId },
      update: {},
      create: { id: organizationId, name: "데모 판매자", type: "SELLER", sellerKind: "BRAND", isDemo: true },
    });

    const segIds: Record<string, string> = {};
    for (const s of segments) {
      const row = await prisma.buyerSegment.upsert({
        where: { organizationId_name: { organizationId, name: s.name } },
        update: s,
        create: { ...s, organizationId },
      });
      segIds[s.name] = row.id;
    }

    // ── [예시] 바이어 ──
    const buyers = [
      { companyName: "[예시] 도쿄 코스메 도매 A사", segment: "K-뷰티 취급 도매", region: "東京", source: "예시 데이터" },
      { companyName: "[예시] 오사카 수입 벤더 B사", segment: "한국 화장품 수입 벤더", region: "大阪", source: "예시 데이터" },
      { companyName: "[예시] EC 셀러 C사", segment: "EC 몰 K-뷰티 셀러", region: "福岡", source: "예시 데이터" },
      { companyName: "[예시] 드럭스토어 D사", segment: "드럭스토어 바이어", region: "名古屋", source: "예시 데이터" },
    ];
    for (const { segment, ...b } of buyers) {
      const data = { ...b, organizationId, segmentId: segIds[segment], notes: "실제 바이어가 아닌 예시입니다." };
      await prisma.buyer.upsert({
        where: { organizationId_companyName: { organizationId, companyName: b.companyName } },
        update: data,
        create: data,
      });
    }

    // ── [예시] 평가 1건 (없을 때만) ──
    const sampleName = "[예시] 시카 진정 세럼";
    const exists = await prisma.product.findFirst({ where: { name: sampleName, organizationId } });
    if (!exists) {
      const input = assessmentSchema.parse({
        product: {
          name: sampleName,
          nameJa: "【サンプル】シカ鎮静セラム",
          brand: "SAMPLE",
          category: "skincare",
          keyFunctions: "鎮静、保湿、肌荒れケア",
          keyIngredients: "CICA（ツボクサエキス）、パンテノール、ヒアルロン酸",
          targetAge: "20〜30代",
          targetGender: "FEMALE",
          targetNeeds: "マスク荒れ・ゆらぎ肌の鎮静ケア",
        },
        korea: {
          oliveYoungRank: 12,
          rankCategory: "스킨케어",
          reviewCount: 3200,
          rating: 4.7,
          monthlySales: null,
          salesHistoryNote: "※예시 데이터 — 실제 판매 이력으로 교체하세요",
        },
        keywords: [
          { keyword: "シカ 美容液", type: "INGREDIENT", monthlyVolume: 12000, yoyChangePct: 25, source: "예시 값 (실측 아님)" },
          { keyword: "ツボクサエキス", type: "INGREDIENT", monthlyVolume: 3000, yoyChangePct: 15, source: "예시 값 (실측 아님)" },
          { keyword: "鎮静 美容液", type: "FUNCTION", monthlyVolume: 2500, yoyChangePct: null, source: "예시 값 (실측 아님)" },
        ],
        japan: { trendNote: null, buyerMeritNote: null },
        sender: {},
      });
      const score = scoreAssessment(input);
      await prisma.product.create({
        data: {
          ...input.product,
          organizationId,
          assessments: {
            create: {
              ...input.korea,
              ...input.japan,
              senderInfo: input.sender,
              score: score.total,
              scoreBreakdown: score as object,
              keywords: { create: input.keywords },
              drafts: {
                create: [
                  { language: "KO", version: 1, ...generateKo(input) },
                  { language: "JA", version: 1, ...generateJa(input) },
                ],
              },
            },
          },
        },
      });
    }

    console.log(`🌱 Seed completed: segments ${segments.length}, example buyers ${buyers.length}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
