/**
 * Cloudflare Turnstile 토큰을 서버에서 확인한다 (공개 폼 스팸 방지).
 * 확인이 안 되면 언제나 false — 키 미설정·네트워크 오류·이상한 응답이어도 저장을 막는다(fail-closed).
 * server action 에서만 import 한다 (TURNSTILE_SECRET_KEY 는 서버 전용, NEXT_PUBLIC_ 아님).
 */
const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export async function verifyTurnstile(token: string, opts: { secret?: string; fetcher?: typeof fetch } = {}): Promise<boolean> {
  const secret = opts.secret ?? process.env.TURNSTILE_SECRET_KEY ?? "";
  if (!secret || !token) return false;
  const fetcher = opts.fetcher ?? fetch;
  try {
    const res = await fetcher(SITEVERIFY, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = (await res.json()) as { success?: unknown };
    return data.success === true;
  } catch {
    return false;
  }
}
