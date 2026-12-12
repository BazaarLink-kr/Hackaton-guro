-- 4단계: 바이어 반응 유형·다음 액션 일자 (기존 sendStatus/replyStatus·IMAP 기록은 그대로)
-- CreateEnum
CREATE TYPE "ResponseType" AS ENUM ('INTERESTED', 'SAMPLE_REQUESTED', 'DECLINED', 'NO_RESPONSE');

-- AlterTable
ALTER TABLE "OutreachLog" ADD COLUMN     "nextActionDate" DATE,
ADD COLUMN     "responseType" "ResponseType";

