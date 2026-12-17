import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { landingRewrite } from "@/lib/domain/access";

/** 로그인 없이 열리는 경로 (접두사 일치) */
export const PUBLIC_PATHS = [
  "/welcome",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/auth",
  "/privacy",
  "/terms",
  "/api/cron",
  "/sheet", // 바이어용 공개 제품 시트 (추측 불가 토큰 주소)
];

const isPublic = (path: string) => PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * 1) Supabase 세션 쿠키 갱신 (@supabase/ssr 표준 방식)
 * 2) 비로그인 첫 주소(/)는 주소를 유지한 채 서비스 안내(/welcome)를 보여 줌
 * 3) 그 밖의 비로그인 요청은 /login?next=… 으로 보냄.
 * 여기서는 빠른 1차 확인만 한다 — 실제 권한·회사 확인은 각 화면과 server action(src/lib/auth.ts)이 한다.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const path = request.nextUrl.pathname;

  let signedIn = false;
  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
          for (const [k, v] of Object.entries(headers ?? {})) response.headers.set(k, v);
        },
      },
    });
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims?.sub);
  }

  if (landingRewrite(path, signedIn)) {
    const target = request.nextUrl.clone(); // ?for=buyer 같은 쿼리를 유지
    target.pathname = "/welcome";
    const rewritten = NextResponse.rewrite(target);
    for (const c of response.cookies.getAll()) rewritten.cookies.set(c);
    return rewritten;
  }
  if (!signedIn && !isPublic(path)) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    const next = path + request.nextUrl.search;
    if (next !== "/") login.searchParams.set("next", next);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  // 정적 파일·이미지·아이콘은 제외
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|logo.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
