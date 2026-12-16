"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSellerOrganization, ensureMembership, getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient, isAuthConfigured } from "@/lib/supabase/server";
import {
  DEMO_READONLY_MESSAGE,
  inviteConfigFromEnv,
  inviteError,
  isDemoEmail,
  onboardingSchema,
  safeNextPath,
  signupSchema,
  type SignupMeta,
} from "@/lib/domain/access";
import { resetDemoPassword } from "@/lib/supabase/admin";

/** 로그인·가입 폼 상태 (useActionState) */
export type AuthState = { errors: string[]; message?: string };

const NOT_CONFIGURED: AuthState = { errors: ["로그인 설정이 아직 완료되지 않았습니다. 관리자에게 문의하세요."] };
const CAPTCHA_ERROR = "보안 확인에 실패했습니다. 확인 상자를 다시 통과한 뒤 시도하세요.";
const str = (fd: FormData, key: string) => String(fd.get(key) ?? "");
/** Turnstile 토큰 (Supabase CAPTCHA 가 꺼져 있으면 비어 있어도 됨) */
const captcha = (fd: FormData) => str(fd, "captchaToken") || undefined;
const isCaptchaError = (e: { code?: string; message: string }) => e.code === "captcha_failed" || /captcha/i.test(e.message);

/** 메일 링크·OAuth 복귀 주소의 기준 (배포·로컬 모두 요청 호스트 기준) */
async function origin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** 로그인 직후: 회사 연결 후 이동할 곳 */
async function afterSignIn(next: string): Promise<string> {
  const user = await getAuthUser();
  if (!user) return "/login";
  return (await ensureMembership(user)) === "ready" ? safeNextPath(next) : "/onboarding";
}

export async function signIn(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!isAuthConfigured) return NOT_CONFIGURED;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: str(fd, "email").trim(),
    password: str(fd, "password"),
    options: { captchaToken: captcha(fd) },
  });
  if (error) {
    if (isCaptchaError(error)) return { errors: [CAPTCHA_ERROR] };
    const unconfirmed = error.code === "email_not_confirmed";
    return { errors: [unconfirmed ? "이메일 인증을 먼저 완료해 주세요." : "이메일 또는 비밀번호가 올바르지 않습니다."] };
  }
  redirect(await afterSignIn(str(fd, "next")));
}

export async function signInDemo(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!isAuthConfigured) return NOT_CONFIGURED;
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!email || !password) return { errors: ["데모 계정이 설정되지 않았습니다."] };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken: captcha(fd) } });
  if (error && isCaptchaError(error)) return { errors: [CAPTCHA_ERROR] };
  // 누군가 데모 비밀번호를 바꿨다면 서버 키로 되돌린다. 보안 확인 토큰은 한 번만 쓸 수 있어 다시 눌러 달라고 안내
  if (error && (await resetDemoPassword(email, password))) {
    return { errors: [], message: "데모 계정을 원래 상태로 되돌렸습니다. 버튼을 한 번 더 눌러 주세요." };
  }
  if (error) {
    console.error("demo sign-in failed", error.message);
    return { errors: ["데모 계정에 로그인하지 못했습니다. 잠시 후 다시 시도하세요."] };
  }
  redirect(await afterSignIn("/"));
}

export async function signInWithGoogle(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!isAuthConfigured) return NOT_CONFIGURED;
  const supabase = await createSupabaseServerClient();
  const back = new URL("/auth/callback", await origin());
  back.searchParams.set("next", safeNextPath(str(fd, "next")));
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: back.toString() } });
  if (error || !data.url) return { errors: ["Google 로그인을 시작하지 못했습니다. 잠시 후 다시 시도하세요."] };
  redirect(data.url);
}

export async function signUp(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!isAuthConfigured) return NOT_CONFIGURED;
  const parsed = signupSchema.safeParse({
    email: str(fd, "email").trim(),
    password: str(fd, "password"),
    name: str(fd, "name"),
    companyName: str(fd, "companyName"),
    sellerKind: str(fd, "sellerKind"),
    inviteCode: str(fd, "inviteCode"),
  });
  if (!parsed.success) return { errors: [...new Set(parsed.error.issues.map((i) => i.message))] };
  const { email, password, ...rest } = parsed.data;
  const inviteProblem = inviteError(rest.inviteCode, inviteConfigFromEnv(process.env));
  if (inviteProblem) return { errors: [inviteProblem] };

  const meta: SignupMeta = rest;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: meta, emailRedirectTo: `${await origin()}/auth/confirm`, captchaToken: captcha(fd) },
  });
  if (error) {
    console.error("signUp failed", error.code, error.message);
    if (isCaptchaError(error)) return { errors: [CAPTCHA_ERROR] };
    if (error.code === "weak_password") return { errors: ["비밀번호가 너무 쉽습니다. 다른 비밀번호를 입력하세요."] };
    if (error.code === "over_email_send_rate_limit") return { errors: ["메일 발송 한도를 넘었습니다. 잠시 후 다시 시도하세요."] };
    return { errors: ["가입하지 못했습니다. 잠시 후 다시 시도하세요."] };
  }
  redirect(`/signup/check-email?email=${encodeURIComponent(email)}`);
}

export async function requestPasswordReset(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!isAuthConfigured) return NOT_CONFIGURED;
  const email = str(fd, "email").trim();
  if (!email) return { errors: ["이메일을 입력하세요."] };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origin()}/reset-password`,
    captchaToken: captcha(fd),
  });
  if (error) console.error("resetPasswordForEmail failed", error.code, error.message);
  if (error && isCaptchaError(error)) return { errors: [CAPTCHA_ERROR] };
  // 가입 여부를 드러내지 않도록 결과와 무관하게 같은 안내
  return { errors: [], message: "가입된 이메일이라면 비밀번호 재설정 메일을 보냈습니다. 메일함을 확인하세요." };
}

export async function updatePassword(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!isAuthConfigured) return NOT_CONFIGURED;
  const password = str(fd, "password");
  if (password.length < 8) return { errors: ["비밀번호는 8자 이상이어야 합니다."] };
  if (password !== str(fd, "confirm")) return { errors: ["두 비밀번호가 다릅니다."] };
  const user = await getAuthUser();
  if (isDemoEmail(user?.email, process.env.DEMO_EMAIL)) return { errors: [DEMO_READONLY_MESSAGE] };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("updateUser failed", error.code, error.message);
    return { errors: ["비밀번호를 바꾸지 못했습니다. 재설정 메일의 링크를 다시 열어 주세요."] };
  }
  redirect(await afterSignIn("/"));
}

export async function completeOnboarding(_: AuthState, fd: FormData): Promise<AuthState> {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  if (isDemoEmail(user.email, process.env.DEMO_EMAIL)) return { errors: [DEMO_READONLY_MESSAGE] };
  const parsed = onboardingSchema.safeParse({
    companyName: str(fd, "companyName"),
    sellerKind: str(fd, "sellerKind"),
    inviteCode: str(fd, "inviteCode"),
  });
  if (!parsed.success) return { errors: [...new Set(parsed.error.issues.map((i) => i.message))] };
  const inviteProblem = inviteError(parsed.data.inviteCode, inviteConfigFromEnv(process.env));
  if (inviteProblem) return { errors: [inviteProblem] };

  await ensureMembership({ ...user, meta: {} }); // AppUser 행 보장 (회사는 만들지 않음)
  const has = await prisma.membership.count({ where: { userId: user.id } });
  if (has === 0) await createSellerOrganization(user.id, parsed.data.companyName, parsed.data.sellerKind);
  redirect("/");
}

export async function signOut(): Promise<void> {
  if (isAuthConfigured) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut({ scope: "local" }); // 이 브라우저만 (공유 데모 계정의 다른 방문자 세션은 유지)
  }
  redirect("/"); // 로그아웃 상태의 / 는 서비스 안내 첫 화면(proxy 가 /welcome 으로 rewrite)
}
