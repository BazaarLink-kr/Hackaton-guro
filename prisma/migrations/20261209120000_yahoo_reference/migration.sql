-- AlterTable
ALTER TABLE "SearchKeyword" ADD COLUMN     "yahooCheckedAt" TIMESTAMP(3),
ADD COLUMN     "yahooShoppingHits" INTEGER,
ADD COLUMN     "yahooWebHits" INTEGER;
