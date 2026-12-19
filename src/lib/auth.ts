import "server-only";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DEFAULT_SEGMENTS } from "@/lib/domain/default-segments";
import { createSupabaseServerClient, isAuthConfigured } from "@/lib/supabase/server";
import { NOT_FOUND_MESSAGE, inviteConfigFromEnv, isDemoEmail, planMembership, writeBlockReason, type SessionContext, type SignupMeta } from "@/lib/domain/access";

export type AuthUser = { id: string; email: string; meta: SignupMeta };

/**
 * 로그인한 Supabase 사용자. 없으면 null.
 * 확인 방식: `auth.getClaims()` — @supabase/ssr README가 권장하는 방식으로, 서명을 검증한 JWT 클레임을 돌려준다
 * (`getSession()`은 쿠키를 검증 없이 믿으므로 서버 권한 판단에 쓰지 않는다).
 */
export async function getAuthUser(): Promise<AuthUser | null> {
  if (!isAuthConfigured) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return { id: claims.sub, email: claims.email ?? "", meta: (claims.user_metadata ?? {}) as SignupMeta };
}

/**
 * 회원(AppUser)을 만들고, 소속 회사가 없으면 가입 메타데이터(초대 코드 재검사)로 판매자 회사를 만든다.
 * 회사를 만들 수 없으면 "onboarding" — 호출한 쪽이 /onboarding 으로 보낸다.
 */
export async function ensureMembership(user: AuthUser): Promise<"ready" | "onboarding"> {
  await prisma.appUser.upsert({
    where: { id: user.id },
    update: { email: user.email },
    create: { id: user.id, email: user.email, name: user.meta.name?.trim() || null },
  });
  const existing = await prisma.membership.count({ where: { userId: user.id } });
  if (existing > 0) return "ready";

  const plan = planMembership(user.meta, inviteConfigFromEnv(process.env), { isDemo: isDemoEmail(user.email, process.env.DEMO_EMAIL) });
  if (plan.kind === "demo") {
    const demoOrg = await prisma.organization.findFirst({ where: { isDemo: true }, orderBy: { createdAt: "asc" }, select: { id: true } });
    if (!demoOrg) return "onboarding";
    await prisma.membership.create({ data: { userId: user.id, organizationId: demoOrg.id, role: "OWNER" } });
    return "ready";
  }
  if (plan.kind === "onboarding") return "onboarding";
  await createSellerOrganization(user.id, plan.name, plan.sellerKind);
  return "ready";
}

/** 판매자 회사 + 소유자 소속을 한 번에 만든다 (가입 확인 · 온보딩 공용) */
export async function createSellerOrganization(userId: string, name: string, sellerKind: "MANUFACTURER" | "BRAND") {
  await prisma.organization.create({
    // 기본 세그먼트(바이어 유형)를 함께 만들어, 처음부터 직접 등록이 막히지 않게 한다
    data: { name, type: "SELLER", sellerKind, members: { create: { userId, role: "OWNER" } }, segments: { create: [...DEFAULT_SEGMENTS] } },
  });
}

async function loadContext(): Promise<SessionContext | "no-session" | "no-org"> {
  const user = await getAuthUser();
  if (!user) return "no-session";
  const row = await prisma.appUser.findUnique({
    where: { id: user.id },
    select: {
      isAdmin: true,
      memberships: { take: 1, orderBy: { createdAt: "asc" }, select: { organization: { select: { id: true, name: true, isDemo: true } } } },
    },
  });
  const org = row?.memberships[0]?.organization;
  if (!row || !org) return "no-org";
  return { userId: user.id, email: user.email, orgId: org.id, orgName: org.name, isDemo: org.isDemo, isAdmin: row.isAdmin };
}

/** 화면용: 로그인한 회사 정보. 세션이 없으면 /login, 회사가 없으면 /onboarding 으로 보낸다 */
export async function getSessionContext(): Promise<SessionContext> {
  const ctx = await loadContext();
  if (ctx === "no-session") redirect("/login");
  if (ctx === "no-org") redirect("/onboarding");
  return ctx;
}

/** 쓰기 server action 첫 줄: 로그인·회사 확인 + 데모(보기 전용) 차단 */
export async function requireWritable(): Promise<{ ok: true; ctx: SessionContext } | { ok: false; errors: string[] }> {
  const ctx = await getSessionContext();
  const blocked = writeBlockReason(ctx);
  if (blocked) return { ok: false, errors: [blocked] };
  return { ok: true, ctx };
}

/** 운영자 전용 server action 첫 줄: 플랫폼 관리자가 아니면 거부한다 (화면은 notFound() 처리) */
export async function requireAdmin(): Promise<{ ok: true; ctx: SessionContext } | { ok: false; errors: string[] }> {
  const ctx = await getSessionContext();
  if (!ctx.isAdmin) return { ok: false, errors: [NOT_FOUND_MESSAGE] };
  return { ok: true, ctx };
}
