import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthTitle } from "@/components/auth-title";
import { LoginForm } from "@/components/auth-forms";
import { LoadingText } from "@/components/ui";
import { getAuthUser } from "@/lib/auth";
import { safeNextPath } from "@/lib/domain/access";

export const metadata = { title: "로그인 — BazaarLink" };

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <>
      <AuthTitle title="로그인" desc="K-뷰티 일본 수출을 단계별로 관리하세요." />
      <Suspense fallback={<LoadingText />}>
        <Login {...props} />
      </Suspense>
    </>
  );
}

async function Login({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = safeNextPath(typeof sp.next === "string" ? sp.next : null);
  if (await getAuthUser()) redirect(next);
  return <LoginForm next={next} linkError={sp.error === "link"} />;
}
