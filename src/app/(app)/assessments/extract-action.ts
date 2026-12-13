"use server";

import { getSessionContext } from "@/lib/auth";
import { ExtractError, extractProductFromPage, type ExtractedProduct } from "@/lib/product-extract";

export type ExtractResult =
  | { ok: true; product: ExtractedProduct; warnings: string[]; finalUrl: string }
  | { ok: false; error: string };

/** 제품 상세 페이지 URL에서 제품 정보 입력 필드를 추출 (저장은 하지 않음, 폼에만 채움) */
export async function extractProductFromUrl(url: string): Promise<ExtractResult> {
  await getSessionContext(); // 로그인 사용자만 (DB에 쓰지 않으므로 데모도 허용)
  if (typeof url !== "string" || !url.trim()) return { ok: false, error: "제품 페이지 URL을 입력하세요." };
  if (url.length > 2000) return { ok: false, error: "URL이 너무 깁니다." };

  try {
    return { ok: true, ...(await extractProductFromPage(url)) };
  } catch (e) {
    if (e instanceof ExtractError) return { ok: false, error: e.message };
    console.error("extractProductFromUrl failed", e);
    return { ok: false, error: "추출 중 오류가 발생했습니다. 잠시 후 다시 시도하세요." };
  }
}
