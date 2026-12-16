"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitBuyerLead, type LeadFormState } from "@/app/(landing)/welcome/actions";
import { ErrorList, primaryBtnCls } from "@/components/form-parts";
import { inputCls } from "@/components/input-styles";
import { Consent, DoneMessage, Field, Honeypot, TextArea } from "@/components/landing/lead-form-parts";
import { Turnstile, useCaptcha } from "@/components/turnstile";
import { CHANNEL_LABEL_JA } from "@/lib/domain/leads";
import { CHANNEL_TYPES } from "@/lib/domain/outreach";
import { CATEGORY_OPTIONS } from "@/lib/domain/types";

const initial: LeadFormState = { status: "idle", errors: [], fields: [] };

/** 바이어 담당자 등록 (일본어) */
export function BuyerLeadForm() {
  const [state, action, pending] = useActionState(submitBuyerLead, initial);
  const cap = useCaptcha();

  if (state.status === "done") {
    return <DoneMessage>ご登録ありがとうございます。BazaarLink より、ご入力のメールアドレスへご連絡いたします。</DoneMessage>;
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="会社名" name="companyName" required maxLength={200} autoComplete="organization" />
        <Field label="ご担当者名" name="contactName" required maxLength={100} autoComplete="name" />
        <Field label="メールアドレス" name="email" type="email" required maxLength={200} autoComplete="email" hint="ご提案メールの送付先" />
        <Field label="電話番号" name="phone" maxLength={30} autoComplete="tel" />
      </div>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">
          業態<span className="text-violet-600"> *</span>
        </span>
        <select name="channelType" required defaultValue="" className={inputCls}>
          <option value="" disabled>
            選択してください
          </option>
          {CHANNEL_TYPES.map((c) => (
            <option key={c} value={c}>
              {CHANNEL_LABEL_JA[c]}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="flex flex-col gap-1 text-sm">
        <legend className="mb-1 font-medium">
          関心カテゴリ<span className="text-violet-600"> *</span>
          <span className="ml-1 text-xs font-normal text-zinc-500">（複数選択可）</span>
        </legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {CATEGORY_OPTIONS.map((c) => (
            <label key={c.value} className="flex items-center gap-1.5">
              <input type="checkbox" name="categories" value={c.value} />
              {c.ja}
            </label>
          ))}
        </div>
      </fieldset>
      <TextArea label="ご希望の条件など" name="conditionNote" maxLength={1000} placeholder="価格帯、ロット、納期、取り扱い中のブランドなど" />
      <Consent name="consentMail">BazaarLink および BazaarLink が紹介する韓国の販売者から、商品提案メールを受け取ることに同意します。</Consent>
      <Consent name="consentShare">
        入力した情報を、BazaarLink が紹介する韓国の販売者へ提供することに同意します。{" "}
        <Link href="/privacy#ja" className="text-zinc-500 underline">
          個人情報の取り扱い
        </Link>
      </Consent>
      <Honeypot />
      <input type="hidden" name="captchaToken" value={cap.token} />
      <Turnstile onToken={cap.setToken} resetKey={pending} language="ja" />
      <ErrorList errors={state.errors} />
      <button type="submit" disabled={pending || cap.waiting} className={primaryBtnCls}>
        {pending ? "送信中..." : "提案を受け取る"}
      </button>
    </form>
  );
}
