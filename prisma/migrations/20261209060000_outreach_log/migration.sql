-- CreateEnum
CREATE TYPE "SendStatus" AS ENUM ('DRAFT_READY', 'SENT');

-- CreateEnum
CREATE TYPE "ReplyStatus" AS ENUM ('UNKNOWN', 'NO_REPLY', 'WAITING', 'REPLIED');

-- CreateEnum
CREATE TYPE "FollowUpStatus" AS ENUM ('NEEDED', 'DONE', 'ON_HOLD', 'NEEDS_INFO');

-- CreateTable
CREATE TABLE "OutreachLog" (
    "id" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "assessmentId" TEXT NOT NULL,
    "koVersion" INTEGER,
    "jaVersion" INTEGER,
    "subject" TEXT NOT NULL,
    "sendStatus" "SendStatus" NOT NULL DEFAULT 'DRAFT_READY',
    "sentAt" TIMESTAMP(3),
    "replyStatus" "ReplyStatus" NOT NULL DEFAULT 'UNKNOWN',
    "followUpStatus" "FollowUpStatus",
    "notes" TEXT,
    "parentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OutreachLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OutreachLog_buyerId_idx" ON "OutreachLog"("buyerId");

-- CreateIndex
CREATE INDEX "OutreachLog_assessmentId_idx" ON "OutreachLog"("assessmentId");

-- CreateIndex
CREATE INDEX "OutreachLog_followUpStatus_idx" ON "OutreachLog"("followUpStatus");

-- AddForeignKey
ALTER TABLE "OutreachLog" ADD CONSTRAINT "OutreachLog_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "Buyer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OutreachLog" ADD CONSTRAINT "OutreachLog_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "DemandAssessment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OutreachLog" ADD CONSTRAINT "OutreachLog_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "OutreachLog"("id") ON DELETE SET NULL ON UPDATE CASCADE;
