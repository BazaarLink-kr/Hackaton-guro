-- 5단계: 견적·거래 조건
-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED');

-- CreateTable
CREATE TABLE "Quote" (
    "id" TEXT NOT NULL,
    "outreachId" TEXT NOT NULL,
    "unitPrice" DECIMAL(14,2),
    "currency" TEXT NOT NULL DEFAULT 'JPY',
    "moq" INTEGER,
    "leadTimeDays" INTEGER,
    "incoterms" TEXT,
    "validUntil" DATE,
    "status" "QuoteStatus" NOT NULL DEFAULT 'DRAFT',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Quote_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_outreachId_fkey" FOREIGN KEY ("outreachId") REFERENCES "OutreachLog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

