import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";

export const isAuthConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/**
 * 요청 쿠키에 묶인 Supabase 클라이언트 (Server Component · Server Action · Route Handler).
 * Server Component에서는 쿠키를 쓸 수 없으므로 setAll 실패는 무시한다 — 세션 갱신은 proxy.ts가 맡는다.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  // 세션 만료 확인에 Date.now()를 쓰므로 프리렌더에서 빼낸다 (Cache Components: blocking-prerender-current-time)
  await io();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Server Component 렌더 중 — proxy가 다음 요청에서 갱신
        }
      },
    },
  });
}
