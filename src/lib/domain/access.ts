import { z } from "zod";

/** 기존 운영 데이터를 소유하는 데모 회사 (보기 전용) */
export const DEMO_ORG_ID = "org_demo";
export const DEMO_READONLY_MESSAGE = "데모 모드에서는 기능이 제한됩니다. 가입하면 직접 입력할 수 있어요.";
/** 다른 회사 데이터에 접근하면 존재 여부를 숨기고 이 문구로 거절 */
export const NOT_FOUND_MESSAGE = "대상을 찾을 수 없습니다.";

export const SELLER_KINDS = ["MANUFACTURER", "BRAND"] as const;
export type SellerKindValue = (typeof SELLER_KINDS)[number];
export const SELLER_KIND_LABEL: Record<SellerKindValue, string> = { MANUFACTURER: "제조사", BRAND: "브랜드사" };

/** Supabase 가입 시 user_metadata 에 담는 값 (사용자가 조작할 수 있으므로 신뢰하지 않고 다시 검사) */
export type SignupMeta = { name?: string; companyName?: string; sellerKind?: string; inviteCode?: string };

export type SessionContext = {
  userId: string;
  email: string;
  orgId: string;
  orgName: string;
  isDemo: boolean;
  isAdmin: boolean;
};

export const INVITE_CODE_REQUIRED = "초대 코드를 입력하세요.";
export const INVITE_CODE_ERROR = "초대 코드가 올바르지 않습니다.";

/** 가입 제한 설정. SIGNUP_OPEN=true 이면 초대 코드 없이 누구나 가입 (그 외 값·미설정은 닫힘) */
export type InviteConfig = { code: string | undefined; open: boolean };

export function inviteConfigFromEnv(env: Record<string, string | undefined>): InviteConfig {
  return { code: env.SIGNUP_INVITE_CODE, open: env.SIGNUP_OPEN?.trim().toLowerCase() === "true" };
}

/** 초대 코드 검사 결과 문구 (통과하면 null) */
export function inviteError(input: string | undefined | null, cfg: InviteConfig): string | null {
  if (cfg.open) return null;
  if (!(input ?? "").trim()) return INVITE_CODE_REQUIRED;
  return inviteCodeMatches(input, cfg.code) ? null : INVITE_CODE_ERROR;
}

/** 초대 코드 일치. 설정이 비어 있으면 누구도 통과하지 못한다 */
export function inviteCodeMatches(input: string | undefined | null, expected: string | undefined): boolean {
  const want = expected?.trim() ?? "";
  if (!want) return false;
  return (input ?? "").trim() === want;
}

const companyNameSchema = z.string().trim().min(1, "회사명을 입력하세요.").max(100, "회사명은 100자 이하로 입력하세요.");
const sellerKindSchema = z.enum(SELLER_KINDS, { error: "판매자 유형을 선택하세요." });
/** 빈 값 허용: 필요 여부는 설정에 따라 inviteError 가 판단 */
const inviteCodeSchema = z.string().trim();

export const signupSchema = z.object({
  email: z.email("이메일 형식이 올바르지 않습니다."),
  password: z.string().min(8, "비밀번호는 8자 이상이어야 합니다."),
  name: z.string().trim().min(1, "이름을 입력하세요.").max(50, "이름은 50자 이하로 입력하세요."),
  companyName: companyNameSchema,
  sellerKind: sellerKindSchema,
  inviteCode: inviteCodeSchema,
});

export const onboardingSchema = z.object({
  companyName: companyNameSchema,
  sellerKind: sellerKindSchema,
  inviteCode: inviteCodeSchema,
});

/**
 * 로그인 직후: 소속 회사가 없을 때 가입 메타데이터로 회사를 만들지, 온보딩 화면으로 보낼지.
 * 데모 계정은 메타데이터와 상관없이 데모 회사에 붙인다(데모 계정으로 일반 회사가 생기지 않게).
 */
export function planMembership(
  meta: SignupMeta | null | undefined,
  invite: InviteConfig,
  account: { isDemo: boolean } = { isDemo: false },
): { kind: "create"; name: string; sellerKind: SellerKindValue } | { kind: "onboarding" } | { kind: "demo" } {
  if (account.isDemo) return { kind: "demo" };
  if (!meta || inviteError(meta.inviteCode, invite)) return { kind: "onboarding" };
  const name = companyNameSchema.safeParse(meta.companyName ?? "");
  const kind = sellerKindSchema.safeParse(meta.sellerKind);
  if (!name.success || !kind.success) return { kind: "onboarding" };
  return { kind: "create", name: name.data, sellerKind: kind.data };
}

/** 쓰기 차단 사유. 데모 회사는 보기 전용 */
export function writeBlockReason(ctx: Pick<SessionContext, "isDemo">): string | null {
  return ctx.isDemo ? DEMO_READONLY_MESSAGE : null;
}

/** 데모 계정 이메일인가 (설정이 비어 있으면 아무도 데모가 아니다) */
export function isDemoEmail(email: string | undefined | null, demoEmail: string | undefined): boolean {
  const want = demoEmail?.trim().toLowerCase() ?? "";
  return want !== "" && (email ?? "").trim().toLowerCase() === want;
}

/** 제어 문자: 브라우저가 URL 해석 전에 탭·개행을 지워 "/\t/evil.com" 이 "//evil.com" 이 된다 */
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

/** 로그인 후 돌아갈 경로. 앱 내부 경로만 허용 (외부 사이트로 튕기는 open redirect 방지) */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\") || CONTROL_CHARS.test(next)) return "/";
  return next;
}

/** 비로그인 방문자가 첫 주소(/)로 오면 주소는 그대로 두고 서비스 안내(/welcome)를 보여 준다 */
export function landingRewrite(path: string, signedIn: boolean): boolean {
  return !signedIn && path === "/";
}
