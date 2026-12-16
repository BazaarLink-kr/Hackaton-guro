"use client";

import Link from "next/link";
import { submitInviteRequest } from "@/app/(landing)/welcome/actions";
import { ChoiceCard, Consent, DoneMessage, Field, TextArea } from "@/components/landing/lead-form-parts";
import { StepHeading, StepWizard, Summary, type WizardValues } from "@/components/landing/step-wizard";
import { SELLER_KINDS, SELLER_KIND_LABEL, type SellerKindValue } from "@/lib/domain/access";
import { INVITE_STEPS } from "@/lib/domain/leads";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const KIND_DESC: Record<SellerKindValue, string> = {
  MANUFACTURER: "자사 공장에서 제품을 생산하는 회사",
  BRAND: "자체 브랜드로 제품을 기획·판매하는 회사",
};

/** 판매자 초대 코드 요청 — 3단계 (한국어) */
export function InviteRequestForm() {
  return (
    <StepWizard
      lang="ko"
      steps={INVITE_STEPS}
      action={submitInviteRequest}
      guideHref="/welcome"
      labels={{
        back: "이전",
        next: "다음",
        submit: "초대 코드 요청하기",
        submitting: "보내는 중...",
        backToGuide: "안내로 돌아가기",
        progress: (c, t) => `${c} / ${t} 단계`,
      }}
      renderStep={(id, values) => <InviteStep id={id} values={values} />}
      done={<DoneMessage>요청을 받았습니다. 확인 후 입력하신 이메일로 초대 코드를 보내 드립니다.</DoneMessage>}
    />
  );
}

function InviteStep({ id, values }: { id: string; values: WizardValues }) {
  switch (id) {
    case "company":
      return (
        <>
          <StepHeading title="회사 정보를 알려 주세요" desc="지금은 초대받은 판매자만 가입할 수 있습니다. 확인 후 초대 코드를 보내 드립니다." />
          <Field label="회사명" name="companyName" required maxLength={100} autoComplete="organization" />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">
              판매자 유형<span className="text-violet-600"> *</span>
            </legend>
            {SELLER_KINDS.map((k) => (
              <ChoiceCard key={k} type="radio" name="sellerKind" value={k} label={SELLER_KIND_LABEL[k]} desc={KIND_DESC[k]} required />
            ))}
          </fieldset>
        </>
      );
    case "contact":
      return (
        <>
          <StepHeading title="담당자 연락처" desc="초대 코드는 입력하신 이메일로 보내 드립니다." />
          <Field label="담당자 이름" name="contactName" required maxLength={50} autoComplete="name" />
          <Field label="이메일" name="email" type="email" required maxLength={200} autoComplete="email" />
          <Field label="연락처 (선택)" name="phone" type="tel" maxLength={30} autoComplete="tel" />
        </>
      );
    default:
      return (
        <>
          <StepHeading title="확인 후 요청해 주세요" desc="수정하려면 [이전]으로 앞 단계로 돌아갈 수 있습니다." />
          <Summary
            rows={[
              ["회사명", one(values.companyName)],
              ["판매자 유형", SELLER_KIND_LABEL[one(values.sellerKind) as SellerKindValue] ?? ""],
              ["담당자", one(values.contactName)],
              ["이메일", one(values.email)],
              ["연락처", one(values.phone)],
            ]}
          />
          <TextArea label="주력 제품·문의 내용 (선택)" name="message" maxLength={1000} placeholder="예: 세럼·크림 중심 스킨케어 브랜드, 일본 드럭스토어 입점 희망" />
          <Consent name="consent">
            초대 코드 발급과 회신을 위해 입력한 정보를 수집·이용하는 데 동의합니다.{" "}
            <Link href="/privacy" target="_blank" className="text-zinc-500 underline">
              개인정보처리방침
            </Link>
          </Consent>
        </>
      );
  }
}
