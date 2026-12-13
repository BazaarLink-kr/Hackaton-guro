import { redirect } from "next/navigation";
import { createSupabaseServerClient, isAuthConfigured } from "@/lib/supabase/server";
import { redirectAfterAuth } from "@/lib/auth-redirect";

/** Google 로그인 복귀: ?code=…&next=… */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!isAuthConfigured || !code) redirect("/login?error=link");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) redirect("/login?error=link");
  return redirectAfterAuth(url.searchParams.get("next"));
}
