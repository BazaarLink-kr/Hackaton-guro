import { AuthTitle } from "@/components/auth-title";
import { ForgotPasswordForm } from "@/components/auth-forms";

export const metadata = { title: "비밀번호 찾기 — BazaarLink" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthTitle title="비밀번호 재설정" desc="가입한 이메일로 재설정 링크를 보내 드립니다." />
      <ForgotPasswordForm />
    </>
  );
}
