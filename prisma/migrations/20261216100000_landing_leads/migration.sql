-- CreateEnum
CREATE TYPE "InviteStatus" AS ENUM ('NEW', 'INVITED', 'DECLINED');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'CONNECTED', 'CLOSED');

-- CreateTable
CREATE TABLE "InviteRequest" (
    "id" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "sellerKind" "SellerKind" NOT NULL,
    "message" TEXT,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "status" "InviteStatus" NOT NULL DEFAULT 'NEW',
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InviteRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuyerLead" (
    "id" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "channelType" "ChannelType" NOT NULL,
    "categories" TEXT[],
    "conditionNote" TEXT,
    "consentMailAt" TIMESTAMP(3) NOT NULL,
    "consentShareAt" TIMESTAMP(3) NOT NULL,
    "consentVersion" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'ja',
    "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BuyerLead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuyerLeadLink" (
    "leadId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuyerLeadLink_pkey" PRIMARY KEY ("leadId","organizationId")
);

-- CreateIndex
CREATE INDEX "InviteRequest_email_createdAt_idx" ON "InviteRequest"("email", "createdAt");

-- CreateIndex
CREATE INDEX "InviteRequest_status_createdAt_idx" ON "InviteRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "BuyerLead_email_createdAt_idx" ON "BuyerLead"("email", "createdAt");

-- CreateIndex
CREATE INDEX "BuyerLead_status_createdAt_idx" ON "BuyerLead"("status", "createdAt");

-- CreateIndex
CREATE INDEX "BuyerLeadLink_buyerId_idx" ON "BuyerLeadLink"("buyerId");

-- AddForeignKey
ALTER TABLE "BuyerLeadLink" ADD CONSTRAINT "BuyerLeadLink_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "BuyerLead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuyerLeadLink" ADD CONSTRAINT "BuyerLeadLink_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuyerLeadLink" ADD CONSTRAINT "BuyerLeadLink_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "Buyer"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- 공개 anon 키로 읽히지 않게 (정책 없음 = anon·authenticated 차단, Prisma 소유자 역할은 통과)
ALTER TABLE "InviteRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BuyerLead" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BuyerLeadLink" ENABLE ROW LEVEL SECURITY;
