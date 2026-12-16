"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import {
  completeOnboarding,
  requestPasswordReset,
  signIn,
  signInDemo,
  signInWithGoogle,
  signUp,
  updatePassword,
  type AuthState,
} from "@/app/(auth)/actions";
import { ErrorList, primaryBtnCls } from "@/components/form-parts";
import { inputCls } from "@/components/input-styles";
import { Turnstile, useCaptcha } from "@/components/turnstile";
import { SELLER_KINDS, SELLER_KIND_LABEL } from "@/lib/domain/access";

const initial: AuthState = { errors: [] };

const secondaryBtnCls =
  "flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800";

function Input({ label, hint, ...props }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input className={inputCls} {...props} />
      {hint && <span className="text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

function SellerKindSelect() {
  return (
    <fieldset className="flex flex-col gap-1 text-sm">
      <legend className="mb-1 font-medium">판매자 유형</legend>
      <div className="flex gap-4">
        {SELLER_KINDS.map((k, i) => (
          <label key={k} className="flex items-center gap-1.5">
            <input type="radio" name="sellerKind" value={k} defaultChecked={i === 1} required />
            {SELLER_KIND_LABEL[k]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Message({ state }: { state: AuthState }) {
  return (
    <>
      <ErrorList errors={state.errors} />
      {state.message && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          {state.message}
        </p>
      )}
    </>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-4">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function GoogleButton({ next, label = "Google로 계속하기" }: { next: string; label?: string }) {
  const [state, action, pending] = useActionState(signInWithGoogle, initial);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="next" value={next} />
      <button type="submit" disabled={pending} className={secondaryBtnCls}>
        <GoogleIcon />
        {label}
      </button>
      <ErrorList errors={state.errors} />
    </form>
  );
}

function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-xs text-zinc-400">
      <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
      {children}
      <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

/** Google 중심 화면: 이메일 입력은 눌러야 펼쳐진다 */
function EmailSection({ label, defaultOpen, children }: { label: string; defaultOpen: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-zinc-500 hover:text-zinc-800 hover:underline dark:hover:text-zinc-200">
        {label}
      </button>
    );
  return (
    <>
      <Divider>{label}</Divider>
      {children}
    </>
  );
}

const CaptchaInput = ({ token }: { token: string }) => <input type="hidden" name="captchaToken" value={token} />;

function InviteInput({ hint }: { hint: string }) {
  return <Input label="초대 코드" name="inviteCode" autoComplete="off" required hint={hint} />;
}

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [state, action, pending] = useActionState(signIn, initial);
  const [demoState, demoAction, demoPending] = useActionState(signInDemo, initial);
  const cap = useCaptcha();
  return (
    <div className="flex flex-col gap-4">
      {linkError && <ErrorList errors={["링크가 만료되었거나 잘못되었습니다. 다시 시도해 주세요."]} />}
      <GoogleButton next={next} />
      <EmailSection label="이메일로 로그인" defaultOpen={state.errors.length > 0}>
        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="next" value={next} />
          <CaptchaInput token={cap.token} />
          <Input label="이메일" name="email" type="email" autoComplete="email" required />
          <Input label="비밀번호" name="password" type="password" autoComplete="current-password" required />
          <Message state={state} />
          <button type="submit" disabled={pending || cap.waiting} className={primaryBtnCls}>
            {pending ? "로그인 중…" : cap.waiting ? "보안 확인 중…" : "로그인"}
          </button>
        </form>
      </EmailSection>
      <div className="flex justify-between text-sm">
        <Link href="/signup" className="font-medium text-violet-700 hover:underline dark:text-violet-400">
          회원가입
        </Link>
        <Link href="/forgot-password" className="text-zinc-500 hover:underline">
          비밀번호를 잊으셨나요?
        </Link>
      </div>
      <Divider>먼저 둘러보기</Divider>
      <form action={demoAction} className="flex flex-col gap-2">
        <CaptchaInput token={cap.token} />
        <button type="submit" disabled={demoPending || cap.waiting} className={secondaryBtnCls}>
          데모로 둘러보기 (보기 전용)
        </button>
        <Message state={demoState} />
      </form>
      <Turnstile onToken={cap.setToken} resetKey={pending || demoPending} />
    </div>
  );
}

export function SignupForm({ inviteRequired }: { inviteRequired: boolean }) {
  const [state, action, pending] = useActionState(signUp, initial);
  const cap = useCaptcha();
  return (
    <div className="flex flex-col gap-4">
      <GoogleButton next="/" label="Google 계정으로 가입" />
      <EmailSection label="이메일로 가입" defaultOpen={state.errors.length > 0}>
        <form action={action} className="flex flex-col gap-3">
          <CaptchaInput token={cap.token} />
          <Input label="이메일" name="email" type="email" autoComplete="email" required />
          <Input label="비밀번호" name="password" type="password" autoComplete="new-password" minLength={8} required hint="8자 이상" />
          <Input label="이름" name="name" autoComplete="name" maxLength={50} required />
          <Input label="회사명" name="companyName" autoComplete="organization" maxLength={100} required />
          <SellerKindSelect />
          {inviteRequired && <InviteInput hint="지금은 초대받은 분만 가입할 수 있어요." />}
          <Turnstile onToken={cap.setToken} resetKey={pending} />
          <Message state={state} />
          <button type="submit" disabled={pending || cap.waiting} className={primaryBtnCls}>
            {pending ? "가입 중…" : cap.waiting ? "보안 확인 중…" : "가입하기"}
          </button>
        </form>
      </EmailSection>
      <p className="text-center text-sm text-zinc-500">
        이미 계정이 있나요?{" "}
        <Link href="/login" className="font-medium text-violet-700 hover:underline dark:text-violet-400">
          로그인
        </Link>
      </p>
      {inviteRequired && (
        <Link href="/welcome/request" className="text-center text-sm text-violet-700 hover:underline dark:text-violet-400">
          초대 코드가 없나요? 초대 코드 요청 →
        </Link>
      )}
    </div>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initial);
  const cap = useCaptcha();
  return (
    <form action={action} className="flex flex-col gap-3">
      <CaptchaInput token={cap.token} />
      <Input label="가입한 이메일" name="email" type="email" autoComplete="email" required />
      <Turnstile onToken={cap.setToken} resetKey={pending} />
      <Message state={state} />
      <button type="submit" disabled={pending || cap.waiting} className={primaryBtnCls}>
        재설정 메일 보내기
      </button>
      <Link href="/login" className="text-center text-sm text-zinc-500 hover:underline">
        로그인으로 돌아가기
      </Link>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Input label="새 비밀번호" name="password" type="password" autoComplete="new-password" minLength={8} required hint="8자 이상" />
      <Input label="새 비밀번호 확인" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      <Message state={state} />
      <button type="submit" disabled={pending} className={primaryBtnCls}>
        비밀번호 변경
      </button>
    </form>
  );
}

export function OnboardingForm({ inviteRequired }: { inviteRequired: boolean }) {
  const [state, action, pending] = useActionState(completeOnboarding, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Input label="회사명" name="companyName" autoComplete="organization" maxLength={100} required />
      <SellerKindSelect />
      {inviteRequired && <InviteInput hint="지금은 초대받은 분만 시작할 수 있어요." />}
      <Message state={state} />
      <button type="submit" disabled={pending} className={primaryBtnCls}>
        시작하기
      </button>
      {inviteRequired && (
        <Link href="/welcome/request" className="text-center text-sm text-violet-700 hover:underline dark:text-violet-400">
          초대 코드가 없나요? 초대 코드 요청 →
        </Link>
      )}
    </form>
  );
}
