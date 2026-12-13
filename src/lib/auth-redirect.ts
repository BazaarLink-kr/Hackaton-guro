import "server-only";
import { redirect } from "next/navigation";
import { ensureMembership, getAuthUser } from "@/lib/auth";
import { safeNextPath } from "@/lib/domain/access";

/**
 * 메일 링크·Google 복귀 후: 회사 연결 → next(내부 경로만) 또는 /onboarding 으로 이동.
 * next/navigation 의 redirect 를 쓴다 — cookies() 로 쓴 세션 쿠키가 응답에 함께 실린다 (Supabase 공식 예제와 같은 방식).
 */
export async function redirectAfterAuth(next: string | null): Promise<never> {
  const user = await getAuthUser();
  if (!user) redirect("/login?error=link");
  const state = await ensureMembership(user);
  redirect(state === "ready" ? safeNextPath(next) : "/onboarding");
}
