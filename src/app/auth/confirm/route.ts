import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, isAuthConfigured } from "@/lib/supabase/server";
import { redirectAfterAuth } from "@/lib/auth-redirect";

/** 가입 인증·비밀번호 재설정 메일 링크: ?token_hash=…&type=email|recovery&next=… */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  if (!isAuthConfigured || !tokenHash || !type) redirect("/login?error=link");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) redirect("/login?error=link");
  return redirectAfterAuth(url.searchParams.get("next"));
}
