import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthTitle } from "@/components/auth-title";
import { ResetPasswordForm } from "@/components/auth-forms";
import { LoadingText } from "@/components/ui";
import { getAuthUser } from "@/lib/auth";

export const metadata = { title: "새 비밀번호 — BazaarLink" };

export default function ResetPasswordPage() {
  return (
    <>
      <AuthTitle title="새 비밀번호 설정" />
      <Suspense fallback={<LoadingText />}>
        <Reset />
      </Suspense>
    </>
  );
}

/** 재설정 메일 링크(/auth/confirm)로 들어온 세션이 있어야 바꿀 수 있다 */
async function Reset() {
  if (!(await getAuthUser())) redirect("/login?error=link");
  return <ResetPasswordForm />;
}
