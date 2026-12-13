import "server-only";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "@/lib/prisma";

/**
 * 데모 계정 비밀번호를 DEMO_PASSWORD 로 되돌린다.
 * 데모 방문자는 세션 토큰으로 Supabase API 를 직접 불러 비밀번호를 바꿀 수 있으므로,
 * 데모 로그인이 실패하면 서버 전용 service role 키로 복구한다. 키가 없으면 아무것도 하지 않는다.
 */
export async function resetDemoPassword(email: string, password: string): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  const row = await prisma.appUser.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } });
  if (!row) return false;
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await admin.auth.admin.updateUserById(row.id, { password });
  if (error) console.error("demo password reset failed", error.code, error.message);
  return !error;
}
