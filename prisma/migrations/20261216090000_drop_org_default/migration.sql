-- 데모 회사 기본값 제거: 생성 경로가 organizationId 를 빠뜨리면 데모 회사로 조용히 들어가지 않고 오류가 난다
ALTER TABLE "Product" ALTER COLUMN "organizationId" DROP DEFAULT;
ALTER TABLE "BuyerSegment" ALTER COLUMN "organizationId" DROP DEFAULT;
ALTER TABLE "Buyer" ALTER COLUMN "organizationId" DROP DEFAULT;
