import { AccountBox } from "@/components/account-box";
import { getSessionContext } from "@/lib/auth";

/** 로그인한 회사·계정 (세션을 읽으므로 반드시 <Suspense> 안에서 렌더) */
export async function AccountMenu() {
  const ctx = await getSessionContext();
  return <AccountBox orgName={ctx.orgName} email={ctx.email} isDemo={ctx.isDemo} isAdmin={ctx.isAdmin} />;
}
