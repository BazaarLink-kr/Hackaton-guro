"use server";

import { getSessionContext } from "@/lib/auth";
import { applyNameGlossary, googleTranslateApiUrl, parseGoogleTranslate, splitBrand } from "@/lib/domain/translate";

export type TranslateResult = { ok: true; text: string } | { ok: false; error: string };

/**
 * 한국어 제품명을 일본어로 번역 (결과는 폼에 채워 사용자가 확인·수정).
 * 보정 사전으로 용어·브랜드를 먼저 일본어로 바꾸고, 브랜드로 시작하면 브랜드와 나머지를 나눠 번역해 띄어 쓴다.
 */
export async function translateKoToJa(input: string, brand?: string | null): Promise<TranslateResult> {
  await getSessionContext(); // 로그인 사용자만 (DB에 쓰지 않으므로 데모도 허용)
  const q = typeof input === "string" ? input.trim() : "";
  if (!q) return { ok: false, error: "번역할 제품명을 먼저 입력하세요." };
  if (q.length > 200) return { ok: false, error: "200자 이하만 번역할 수 있습니다." };

  try {
    const parts = (splitBrand(q, typeof brand === "string" ? brand : null) ?? [q]).map(applyNameGlossary);
    // 한글이 남은 부분만 번역 (사전으로 이미 일본어가 된 브랜드 등은 그대로)
    const hangul = (t: string) => /[가-힣]/.test(t);
    const todo = parts.filter(hangul);
    let done: string[] = [];
    if (todo.length) {
      // 줄마다 따로 번역됨 → 한 번에 요청
      const res = await fetch(googleTranslateApiUrl(todo.join("\n")), {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      });
      if (!res.ok) return { ok: false, error: `번역 서비스 응답 오류 (HTTP ${res.status})` };
      done = (parseGoogleTranslate(await res.json()) ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      if (done.length !== todo.length) return { ok: false, error: "번역 결과를 읽지 못했습니다." };
    }
    const text = parts.map((p) => (hangul(p) ? done.shift()! : p)).join(" ");
    return text ? { ok: true, text } : { ok: false, error: "번역 결과를 읽지 못했습니다." };
  } catch (e) {
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return { ok: false, error: timeout ? "번역 서비스 응답 시간 초과" : "번역 서비스에 연결하지 못했습니다." };
  }
}
