-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "KeywordType" AS ENUM ('PRODUCT_NAME', 'INGREDIENT', 'FUNCTION');

-- CreateEnum
CREATE TYPE "DraftLanguage" AS ENUM ('KO', 'JA');

-- CreateEnum
CREATE TYPE "DraftStatus" AS ENUM ('DRAFT', 'FINAL');

-- CreateEnum
CREATE TYPE "ChannelType" AS ENUM ('WHOLESALE', 'IMPORT_VENDOR', 'OFFLINE_RETAIL', 'ONLINE_EC');

-- CreateEnum
CREATE TYPE "BuyerPriority" AS ENUM ('A', 'B', 'C');

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameJa" TEXT,
    "brand" TEXT,
    "category" TEXT NOT NULL,
    "keyFunctions" TEXT NOT NULL,
    "keyIngredients" TEXT NOT NULL,
    "targetAge" TEXT,
    "targetNeeds" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DemandAssessment" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "oliveYoungRank" INTEGER,
    "rankCategory" TEXT,
    "reviewCount" INTEGER,
    "rating" DOUBLE PRECISION,
    "monthlySales" INTEGER,
    "salesHistoryNote" TEXT,
    "trendNote" TEXT,
    "buyerMeritNote" TEXT,
    "senderInfo" JSONB NOT NULL,
    "score" INTEGER NOT NULL,
    "scoreBreakdown" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DemandAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchKeyword" (
    "id" TEXT NOT NULL,
    "assessmentId" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "type" "KeywordType" NOT NULL,
    "monthlyVolume" INTEGER,
    "yoyChangePct" DOUBLE PRECISION,
    "source" TEXT,
    "checkedAt" TIMESTAMP(3),

    CONSTRAINT "SearchKeyword_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProposalDraft" (
    "id" TEXT NOT NULL,
    "assessmentId" TEXT NOT NULL,
    "language" "DraftLanguage" NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "DraftStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProposalDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuyerSegment" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "channelType" "ChannelType" NOT NULL,
    "categoryPreference" TEXT,
    "priority" "BuyerPriority" NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BuyerSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Buyer" (
    "id" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "companyNameJa" TEXT,
    "segmentId" TEXT NOT NULL,
    "contactName" TEXT,
    "email" TEXT,
    "website" TEXT,
    "region" TEXT,
    "source" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Buyer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DemandAssessment_productId_createdAt_idx" ON "DemandAssessment"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "SearchKeyword_assessmentId_idx" ON "SearchKeyword"("assessmentId");

-- CreateIndex
CREATE UNIQUE INDEX "ProposalDraft_assessmentId_language_version_key" ON "ProposalDraft"("assessmentId", "language", "version");

-- CreateIndex
CREATE UNIQUE INDEX "BuyerSegment_name_key" ON "BuyerSegment"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Buyer_companyName_key" ON "Buyer"("companyName");

-- CreateIndex
CREATE INDEX "Buyer_segmentId_idx" ON "Buyer"("segmentId");

-- AddForeignKey
ALTER TABLE "DemandAssessment" ADD CONSTRAINT "DemandAssessment_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchKeyword" ADD CONSTRAINT "SearchKeyword_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "DemandAssessment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProposalDraft" ADD CONSTRAINT "ProposalDraft_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "DemandAssessment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Buyer" ADD CONSTRAINT "Buyer_segmentId_fkey" FOREIGN KEY ("segmentId") REFERENCES "BuyerSegment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
