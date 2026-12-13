import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthTitle } from "@/components/auth-title";
import { OnboardingForm } from "@/components/auth-forms";
import { LoadingText } from "@/components/ui";
import { getAuthUser } from "@/lib/auth";
import { inviteConfigFromEnv } from "@/lib/domain/access";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "회사 정보 — BazaarLink" };

export default function OnboardingPage() {
  return (
    <>
      <AuthTitle title="회사 정보 입력" desc="처음 한 번만 입력하면 됩니다." />
      <Suspense fallback={<LoadingText />}>
        <Onboarding />
      </Suspense>
    </>
  );
}

async function Onboarding() {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  if ((await prisma.membership.count({ where: { userId: user.id } })) > 0) redirect("/");
  return (
    <>
      <p className="mb-4 text-sm text-zinc-500">{user.email}</p>
      <OnboardingForm inviteRequired={!inviteConfigFromEnv(process.env).open} />
    </>
  );
}
