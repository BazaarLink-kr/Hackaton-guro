import Link from "next/link";
import { Suspense } from "react";
import { AuthTitle } from "@/components/auth-title";

export const metadata = { title: "메일 확인 — BazaarLink" };

export default function CheckEmailPage(props: PageProps<"/signup/check-email">) {
  return (
    <>
      <AuthTitle title="인증 메일을 보냈습니다" />
      <Suspense fallback={null}>
        <Sent {...props} />
      </Suspense>
      <p className="mt-4 text-sm text-zinc-500">
        메일의 [이메일 인증하기] 버튼을 누르면 가입이 완료됩니다. 메일이 보이지 않으면 스팸함도 확인해 주세요.
      </p>
      <Link href="/login" className="mt-5 block text-center text-sm text-violet-700 hover:underline dark:text-violet-400">
        로그인으로 돌아가기
      </Link>
    </>
  );
}

async function Sent({ searchParams }: PageProps<"/signup/check-email">) {
  const { email } = await searchParams;
  return typeof email === "string" ? <p className="text-sm font-medium">{email}</p> : null;
}
