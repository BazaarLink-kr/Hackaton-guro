"use server";

import { getSessionContext } from "@/lib/auth";
import { parseYahooCounts, yahooSearchUrl, type YahooCounts } from "@/lib/domain/yahoo-counts";

export type YahooLookupResult =
  | ({ ok: true; checkedAt: string; url: string } & YahooCounts)
  | { ok: false; error: string };

const MAX_BYTES = 4 * 1024 * 1024;

/** 키워드 1개를 Yahoo! JAPAN에서 검색해 참고 지표(웹 결과 수·쇼핑 상품 수)를 반환 */
export async function lookupYahooJapan(keyword: string): Promise<YahooLookupResult> {
  await getSessionContext(); // 로그인 사용자만 (DB에 쓰지 않으므로 데모도 허용)
  const q = typeof keyword === "string" ? keyword.trim() : "";
  if (!q) return { ok: false, error: "키워드를 먼저 입력하세요." };
  if (q.length > 100) return { ok: false, error: "키워드가 너무 깁니다(100자 이하)." };

  const url = yahooSearchUrl(q);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
        "Accept-Language": "ja,en;q=0.5",
      },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, error: `Yahoo! JAPAN 응답 오류 (HTTP ${res.status})` };
    const html = (await res.text()).slice(0, MAX_BYTES);
    const counts = parseYahooCounts(html);
    if (counts.webHits === null && counts.shoppingHits === null) {
      return { ok: false, error: "검색 결과 수를 찾지 못했습니다. 잠시 후 다시 시도하거나 새 탭에서 확인하세요." };
    }
    return { ok: true, ...counts, checkedAt: new Date().toISOString(), url };
  } catch (e) {
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return { ok: false, error: timeout ? "Yahoo! JAPAN 응답 시간 초과" : "Yahoo! JAPAN에 연결하지 못했습니다." };
  }
}
