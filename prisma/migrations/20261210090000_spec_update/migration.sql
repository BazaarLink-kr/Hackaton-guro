-- spec.md 업데이트안 반영
-- 기존 행을 보존하기 위해 enum 값은 RENAME VALUE로 바꾼다 (Prisma 기본 생성문은 기존 값 캐스팅에 실패).

-- 채널 유형: WHOLESALER / DISTRIBUTOR_TRADER / RETAIL_VARIETY_DRUG / EC_PLATFORM / OTHER
ALTER TYPE "ChannelType" RENAME VALUE 'WHOLESALE' TO 'WHOLESALER';
ALTER TYPE "ChannelType" RENAME VALUE 'IMPORT_VENDOR' TO 'DISTRIBUTOR_TRADER';
ALTER TYPE "ChannelType" RENAME VALUE 'OFFLINE_RETAIL' TO 'RETAIL_VARIETY_DRUG';
ALTER TYPE "ChannelType" RENAME VALUE 'ONLINE_EC' TO 'EC_PLATFORM';
ALTER TYPE "ChannelType" ADD VALUE 'OTHER';

-- 초안 상태: DRAFT / READY / SENT / ARCHIVED (기존 '확정본' FINAL → READY)
ALTER TYPE "DraftStatus" RENAME VALUE 'FINAL' TO 'READY';
ALTER TYPE "DraftStatus" ADD VALUE 'SENT';
ALTER TYPE "DraftStatus" ADD VALUE 'ARCHIVED';

-- 제품 카테고리: 한국어 세부 분류 → 6개 코드
UPDATE "Product" SET "category" = CASE "category"
  WHEN '토너' THEN 'skincare'
  WHEN '세럼/에센스' THEN 'skincare'
  WHEN '앰플' THEN 'skincare'
  WHEN '로션/에멀전' THEN 'skincare'
  WHEN '크림' THEN 'skincare'
  WHEN '선케어' THEN 'skincare'
  WHEN '마스크팩' THEN 'mask_special'
  WHEN '클렌징' THEN 'cleansing'
  WHEN '기타' THEN 'other'
  ELSE "category"
END;

-- 평가 차수 (제품별 v1, v2…) — 기존 행은 생성 순서로 채움
ALTER TABLE "DemandAssessment" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;
UPDATE "DemandAssessment" d
SET "version" = r.rn
FROM (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "productId" ORDER BY "createdAt", "id") AS rn
  FROM "DemandAssessment"
) r
WHERE d."id" = r."id";

-- 수요 발생 뉴스 한 줄 (선택)
ALTER TABLE "DemandAssessment" ADD COLUMN "newsLine" TEXT,
ADD COLUMN "newsSource" TEXT,
ADD COLUMN "newsDate" TEXT;

-- 바이어 어필용 핵심 키워드 직접 지정
ALTER TABLE "SearchKeyword" ADD COLUMN "appealFlag" BOOLEAN NOT NULL DEFAULT false;
