-- AlterTable
ALTER TABLE "OutreachLog" ADD COLUMN     "repliedAt" TIMESTAMP(3),
ADD COLUMN     "replyFrom" TEXT,
ADD COLUMN     "replyMessageId" TEXT,
ADD COLUMN     "replySnippet" TEXT,
ADD COLUMN     "replySubject" TEXT;

-- CreateIndex
CREATE INDEX "OutreachLog_replyMessageId_idx" ON "OutreachLog"("replyMessageId");
