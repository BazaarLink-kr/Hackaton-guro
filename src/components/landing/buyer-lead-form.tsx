"use client";

import Link from "next/link";
import { submitBuyerLead } from "@/app/(landing)/welcome/actions";
import { ChoiceCard, Consent, DoneMessage, Field, TextArea } from "@/components/landing/lead-form-parts";
import { StepHeading, StepWizard, Summary, type WizardValues } from "@/components/landing/step-wizard";
import { BUYER_STEPS, CHANNEL_LABEL_JA } from "@/lib/domain/leads";
import { CHANNEL_TYPES, type ChannelType } from "@/lib/domain/outreach";
import { CATEGORY_OPTIONS } from "@/lib/domain/types";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const many = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);

/** 바이어 담당자 등록 — 4단계 (일본어) */
export function BuyerLeadForm() {
  return (
    <StepWizard
      lang="ja"
      steps={BUYER_STEPS}
      action={submitBuyerLead}
      guideHref="/welcome?for=buyer"
      labels={{
        back: "戻る",
        next: "次へ",
        submit: "提案を受け取る",
        submitting: "送信中...",
        backToGuide: "ご案内に戻る",
        progress: (c, t) => `ステップ ${c} / ${t}`,
      }}
      validateStep={(id, form) =>
        id === "interest" && new FormData(form).getAll("categories").length === 0 ? "関心カテゴリを1つ以上選んでください。" : null
      }
      renderStep={(id, values) => <BuyerStep id={id} values={values} />}
      done={<DoneMessage>ご登録ありがとうございます。BazaarLink より、ご入力のメールアドレスへご連絡いたします。</DoneMessage>}
    />
  );
}

function BuyerStep({ id, values }: { id: string; values: WizardValues }) {
  switch (id) {
    case "company":
      return (
        <>
          <StepHeading title="会社について教えてください" desc="ご関心に合う韓国の販売者をご紹介するために使います。" />
          <Field label="会社名" name="companyName" required maxLength={200} autoComplete="organization" />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">
              業態<span className="text-violet-600"> *</span>
            </legend>
            {CHANNEL_TYPES.map((c) => (
              <ChoiceCard key={c} type="radio" name="channelType" value={c} label={CHANNEL_LABEL_JA[c]} required />
            ))}
          </fieldset>
        </>
      );
    case "contact":
      return (
        <>
          <StepHeading title="ご担当者様の連絡先" desc="ご提案メールはこちらのアドレスへお送りします。" />
          <Field label="ご担当者名" name="contactName" required maxLength={100} autoComplete="name" />
          <Field label="メールアドレス" name="email" type="email" required maxLength={200} autoComplete="email" />
          <Field label="電話番号（任意）" name="phone" type="tel" maxLength={30} autoComplete="tel" />
        </>
      );
    case "interest":
      return (
        <>
          <StepHeading title="ご関心のカテゴリを選んでください" desc="複数選択できます。ご希望の条件があればあわせてご記入ください。" />
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">関心カテゴリ</legend>
            {CATEGORY_OPTIONS.map((c) => (
              <ChoiceCard key={c.value} type="checkbox" name="categories" value={c.value} label={c.ja} />
            ))}
          </fieldset>
          <TextArea label="ご希望の条件など（任意）" name="conditionNote" maxLength={1000} placeholder="価格帯、ロット、納期、取り扱い中のブランドなど" />
        </>
      );
    default: {
      const channel = one(values.channelType) as ChannelType;
      const cats = many(values.categories).map((v) => CATEGORY_OPTIONS.find((o) => o.value === v)?.ja ?? v);
      return (
        <>
          <StepHeading title="内容をご確認ください" desc="修正する場合は「戻る」で前のステップに戻れます。" />
          <Summary
            rows={[
              ["会社名", one(values.companyName)],
              ["業態", CHANNEL_LABEL_JA[channel] ?? ""],
              ["ご担当者名", one(values.contactName)],
              ["メールアドレス", one(values.email)],
              ["電話番号", one(values.phone)],
              ["関心カテゴリ", cats.join("、")],
              ["ご希望の条件", one(values.conditionNote)],
            ]}
          />
          <div className="flex flex-col gap-3">
            <Consent name="consentMail">BazaarLink および BazaarLink が紹介する韓国の販売者から、商品提案メールを受け取ることに同意します。</Consent>
            <Consent name="consentShare">
              入力した情報を、BazaarLink が紹介する韓国の販売者へ提供することに同意します。{" "}
              <Link href="/privacy#ja" target="_blank" className="text-zinc-500 underline">
                個人情報の取り扱い
              </Link>
            </Consent>
          </div>
        </>
      );
    }
  }
}
