import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthTitle } from "@/components/auth-title";
import { SignupForm } from "@/components/auth-forms";
import { LoadingText } from "@/components/ui";
import { getAuthUser } from "@/lib/auth";
import { inviteConfigFromEnv } from "@/lib/domain/access";

export const metadata = { title: "회원가입 — BazaarLink" };

export default function SignupPage() {
  return (
    <>
      <AuthTitle title="판매자 회원가입" desc="제조사·브랜드사가 자기 회사 데이터로 수출 과정을 관리합니다." />
      <Suspense fallback={<LoadingText />}>
        <Signup />
      </Suspense>
    </>
  );
}

async function Signup() {
  if (await getAuthUser()) redirect("/");
  return <SignupForm inviteRequired={!inviteConfigFromEnv(process.env).open} />;
}
