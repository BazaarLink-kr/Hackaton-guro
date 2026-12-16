"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitInviteRequest, type LeadFormState } from "@/app/(landing)/welcome/actions";
import { ErrorList, primaryBtnCls } from "@/components/form-parts";
import { Consent, DoneMessage, Field, Honeypot, TextArea } from "@/components/landing/lead-form-parts";
import { Turnstile, useCaptcha } from "@/components/turnstile";
import { SELLER_KINDS, SELLER_KIND_LABEL } from "@/lib/domain/access";

const initial: LeadFormState = { status: "idle", errors: [], fields: [] };

/** 판매자 초대 코드 요청 (한국어) */
export function InviteRequestForm() {
  const [state, action, pending] = useActionState(submitInviteRequest, initial);
  const cap = useCaptcha();

  if (state.status === "done") {
    return <DoneMessage>요청을 받았습니다. 확인 후 입력하신 이메일로 초대 코드를 보내 드립니다.</DoneMessage>;
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="회사명" name="companyName" required maxLength={100} autoComplete="organization" />
        <Field label="담당자 이름" name="contactName" required maxLength={50} autoComplete="name" />
        <Field label="이메일" name="email" type="email" required maxLength={200} autoComplete="email" hint="초대 코드를 받을 주소" />
        <Field label="연락처" name="phone" maxLength={30} autoComplete="tel" />
      </div>
      <fieldset className="flex flex-col gap-1 text-sm">
        <legend className="mb-1 font-medium">
          판매자 유형<span className="text-violet-600"> *</span>
        </legend>
        <div className="flex gap-4">
          {SELLER_KINDS.map((k, i) => (
            <label key={k} className="flex items-center gap-1.5">
              <input type="radio" name="sellerKind" value={k} defaultChecked={i === 1} required />
              {SELLER_KIND_LABEL[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <TextArea label="주력 제품·문의 내용" name="message" maxLength={1000} placeholder="예: 세럼·크림 중심 스킨케어 브랜드, 일본 드럭스토어 입점 희망" />
      <Consent name="consent">
        초대 코드 발급과 회신을 위해 입력한 정보를 수집·이용하는 데 동의합니다.{" "}
        <Link href="/privacy" className="text-zinc-500 underline">
          개인정보처리방침
        </Link>
      </Consent>
      <Honeypot />
      <input type="hidden" name="captchaToken" value={cap.token} />
      <Turnstile onToken={cap.setToken} resetKey={pending} />
      <ErrorList errors={state.errors} />
      <button type="submit" disabled={pending || cap.waiting} className={primaryBtnCls}>
        {pending ? "보내는 중..." : "초대 코드 요청하기"}
      </button>
    </form>
  );
}
