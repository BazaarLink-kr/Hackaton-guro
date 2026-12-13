-- CreateEnum
CREATE TYPE "TargetGender" AS ENUM ('FEMALE', 'MALE', 'UNISEX');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "targetGender" "TargetGender";

-- 기존 자유 입력("20〜30代女性")에서 성별을 분리: 성별 단어가 있으면 targetGender로 옮기고 연령 문자열에서 뺀다.
-- 남녀가 함께 쓰였으면 UNISEX. 성별 단어가 없는 행은 그대로 둔다.
UPDATE "Product"
SET "targetGender" = (CASE
    WHEN "targetAge" ~ '(男女|ユニセックス|남녀|男性.*女性|女性.*男性|남성.*여성|여성.*남성)' THEN 'UNISEX'
    WHEN "targetAge" ~ '(女性|レディース|여성)' THEN 'FEMALE'
    ELSE 'MALE'
  END)::"TargetGender"
WHERE "targetAge" ~ '(男女|ユニセックス|남녀|女性|レディース|여성|男性|メンズ|남성)';

UPDATE "Product"
SET "targetAge" = NULLIF(
    btrim(regexp_replace(
      regexp_replace("targetAge", '(男女兼用|男女|ユニセックス|남녀\s*공용|남녀|女性|レディース|여성|男性|メンズ|남성)', '', 'g'),
      '^\s*[の・、,/]\s*|\s*[の・、,/]\s*$', '', 'g')),
    '')
WHERE "targetGender" IS NOT NULL;
