-- CreateEnum
CREATE TYPE "OrgType" AS ENUM ('SELLER', 'BUYER');
-- CreateEnum
CREATE TYPE "SellerKind" AS ENUM ('MANUFACTURER', 'BRAND');
-- CreateEnum
CREATE TYPE "BuyerKind" AS ENUM ('WHOLESALER', 'RETAIL_OFFLINE', 'RETAIL_ONLINE', 'IMPORTER', 'OTHER');
-- CreateEnum
CREATE TYPE "MemberRole" AS ENUM ('OWNER', 'MEMBER');
-- DropIndex
DROP INDEX "Buyer_companyName_key";
-- DropIndex
DROP INDEX "BuyerSegment_name_key";
-- AlterTable
ALTER TABLE "Buyer" ADD COLUMN     "organizationId" TEXT NOT NULL DEFAULT 'org_demo';
-- AlterTable
ALTER TABLE "BuyerSegment" ADD COLUMN     "organizationId" TEXT NOT NULL DEFAULT 'org_demo';
-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "organizationId" TEXT NOT NULL DEFAULT 'org_demo';
-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "OrgType" NOT NULL,
    "sellerKind" "SellerKind",
    "buyerKind" "BuyerKind",
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);
-- 데모 회사: 기존 데이터(제품·바이어·세그먼트)는 기본값으로 이 회사 소유가 된다. 데모는 보기 전용.
-- organizationId 기본값('org_demo')은 배포 사이 공백 동안 옛 코드 보호용이며, 후속 마이그레이션에서 제거한다.
INSERT INTO "Organization" ("id", "name", "type", "sellerKind", "isDemo", "createdAt")
VALUES ('org_demo', '데모 판매자', 'SELLER', 'BRAND', true, CURRENT_TIMESTAMP);
-- CreateTable
CREATE TABLE "AppUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "isAdmin" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AppUser_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "Membership" (
    "userId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "role" "MemberRole" NOT NULL DEFAULT 'OWNER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Membership_pkey" PRIMARY KEY ("userId","organizationId")
);
-- CreateIndex
CREATE UNIQUE INDEX "AppUser_email_key" ON "AppUser"("email");
-- CreateIndex
CREATE INDEX "Membership_organizationId_idx" ON "Membership"("organizationId");
-- CreateIndex
CREATE UNIQUE INDEX "Buyer_organizationId_companyName_key" ON "Buyer"("organizationId", "companyName");
-- CreateIndex
CREATE UNIQUE INDEX "BuyerSegment_organizationId_name_key" ON "BuyerSegment"("organizationId", "name");
-- CreateIndex
CREATE INDEX "Product_organizationId_idx" ON "Product"("organizationId");
-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AppUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "BuyerSegment" ADD CONSTRAINT "BuyerSegment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Buyer" ADD CONSTRAINT "Buyer_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
