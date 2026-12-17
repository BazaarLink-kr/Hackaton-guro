-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "certifications" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "environments" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "images" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "ingredients" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "positioning" TEXT,
ADD COLUMN     "sheetToken" TEXT,
ADD COLUMN     "tests" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "volume" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Product_sheetToken_key" ON "Product"("sheetToken");

