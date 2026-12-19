import { z } from "zod";
import { SELLER_KINDS } from "./access";
import { CHANNEL_TYPES, type ChannelType } from "./outreach";
import { CATEGORY_OPTIONS } from "./types";

/** 바이어 동의 문구 버전. 문구를 바꾸면 날짜를 올린다 (누가 어떤 문구에 동의했는지 남기기 위함) */
export const CONSENT_VERSION = "2026-12-16";

export const INVITE_STATUSES = ["NEW", "INVITED", "DECLINED"] as const;
export const LEAD_STATUSES = ["NEW", "CONNECTED", "CLOSED"] as const;
export type InviteStatusValue = (typeof INVITE_STATUSES)[number];
export type LeadStatusValue = (typeof LEAD_STATUSES)[number];
export const INVITE_STATUS_LABEL: Record<InviteStatusValue, string> = { NEW: "신규", INVITED: "초대함", DECLINED: "보류" };
export const LEAD_STATUS_LABEL: Record<LeadStatusValue, string> = { NEW: "신규", CONNECTED: "연결됨", CLOSED: "종료" };

/** 바이어 업태(= 기존 채널 유형) 일본어 라벨 */
export const CHANNEL_LABEL_JA: Record<ChannelType, string> = {
  WHOLESALER: "卸売",
  DISTRIBUTOR_TRADER: "輸入商社・専門商社",
  RETAIL_VARIETY_DRUG: "バラエティショップ・ドラッグストア",
  EC_PLATFORM: "EC",
  OTHER: "その他",
};

const CATEGORY_VALUES = CATEGORY_OPTIONS.map((c) => c.value) as [string, ...string[]];

const required = (max: number) => z.string().trim().min(1).max(max);
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));
const email = z.string().trim().toLowerCase().max(200).pipe(z.email());
const checked = z.literal("on");

/** 동의 체크값은 저장 형태(동의 시각)로 따로 남기므로 출력에서 뺀다 */
function omit<T extends object, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> {
  const out = { ...obj };
  for (const k of keys) delete out[k];
  return out;
}

/** 판매자 초대 코드 요청 (한국어 폼) */
export const inviteRequestSchema = z
  .object({
    companyName: required(100),
    contactName: required(50),
    email,
    phone: optional(30),
    sellerKind: z.enum(SELLER_KINDS),
    message: optional(1000),
    consent: checked,
  })
  .transform((v) => omit(v, ["consent"]));

/** 바이어 담당자 등록 (일본어 폼) */
export const buyerLeadSchema = z
  .object({
    companyName: required(200),
    contactName: required(100),
    email,
    phone: optional(30),
    channelType: z.enum(CHANNEL_TYPES),
    categories: z.array(z.enum(CATEGORY_VALUES)).min(1),
    conditionNote: optional(1000),
    consentMail: checked,
    consentShare: checked,
  })
  .transform((v) => omit(v, ["consentMail", "consentShare"]));

export type InviteRequestInput = z.output<typeof inviteRequestSchema>;
export type BuyerLeadInput = z.output<typeof buyerLeadSchema>;

/** 같은 이메일의 직전 접수가 hours 시간 안이면 중복 (새로 저장하지 않음) */
export function isRecentDuplicate(lastCreatedAt: Date | null, now: Date, hours = 24): boolean {
  if (!lastCreatedAt) return false;
  return now.getTime() - lastCreatedAt.getTime() < hours * 60 * 60 * 1000;
}

const LEAD_FIELD_JA: Record<string, string> = {
  companyName: "「会社名」を確認してください。",
  contactName: "「ご担当者名」を確認してください。",
  email: "「メールアドレス」を確認してください。",
  phone: "「電話番号」を確認してください。",
  channelType: "「業態」を選んでください。",
  categories: "「関心カテゴリ」を1つ以上選んでください。",
  conditionNote: "「ご希望の条件」は1000文字以内でご入力ください。",
  consentMail: "提案メール受信への同意が必要です。",
  consentShare: "販売者への提供への同意が必要です。",
};
/** 바이어 폼 검증 오류(필드 경로) → 일본어 안내 */
export function leadFieldErrorJa(path: string): string {
  return LEAD_FIELD_JA[path] ?? "入力内容をご確認ください。";
}

const INVITE_FIELD_KO: Record<string, string> = {
  companyName: "회사명을 확인하세요(100자 이내).",
  contactName: "담당자 이름을 확인하세요(50자 이내).",
  email: "이메일 주소를 확인하세요.",
  phone: "연락처를 확인하세요(30자 이내).",
  sellerKind: "판매자 유형을 선택하세요.",
  message: "문의 내용은 1000자 이내로 입력하세요.",
  consent: "개인정보 수집·이용에 동의해 주세요.",
};
/** 초대 코드 요청 폼 검증 오류(필드 경로) → 한국어 안내 */
export function inviteFieldErrorKo(path: string): string {
  return INVITE_FIELD_KO[path] ?? "입력 내용을 확인하세요.";
}

export type ConnectionPlan =
  | { kind: "reject"; reason: string }
  | { kind: "noop" }
  | { kind: "link-existing"; buyerId: string }
  | { kind: "create" };

/** 바이어 접수를 판매자 회사에 연결할 때 할 일을 정한다. 동의 → 중복 연결 → 같은 회사명 바이어 순으로 본다. */
export function planConnection(args: { alreadyLinked: boolean; existingBuyerId: string | null; consentShare: boolean }): ConnectionPlan {
  if (!args.consentShare) return { kind: "reject", reason: "판매자 제공 동의가 없는 접수입니다." };
  if (args.alreadyLinked) return { kind: "noop" };
  if (args.existingBuyerId) return { kind: "link-existing", buyerId: args.existingBuyerId };
  return { kind: "create" };
}

/** 단계별 등록 화면의 단계. fields 는 폼 입력 이름(= 스키마 필드) */
export type WizardStep = { id: string; title: string; fields: readonly string[] };

export const BUYER_STEPS: readonly WizardStep[] = [
  { id: "company", title: "会社情報", fields: ["companyName", "channelType"] },
  { id: "contact", title: "ご担当者", fields: ["contactName", "email", "phone"] },
  { id: "interest", title: "ご関心", fields: ["categories", "conditionNote"] },
  { id: "confirm", title: "確認・送信", fields: ["consentMail", "consentShare"] },
];

export const INVITE_STEPS: readonly WizardStep[] = [
  { id: "company", title: "회사 정보", fields: ["companyName", "sellerKind"] },
  { id: "contact", title: "담당자", fields: ["contactName", "email", "phone"] },
  { id: "confirm", title: "확인·요청", fields: ["message", "consent"] },
];

/** 오류 필드가 들어 있는 첫 단계 index. 없으면 -1 */
export function firstStepWithField(steps: readonly WizardStep[], fields: readonly string[]): number {
  return steps.findIndex((s) => s.fields.some((f) => fields.includes(f)));
}

export type SellerForLead = { id: string; name: string; products: { category: string; verified: boolean }[] };
export type SuitableSeller = { id: string; name: string; matchedCategories: string[]; verifiedCount: number };

/** 관리자 접수함: 바이어 관심 카테고리와 겹치는 제품이 있는 판매자 (이미 연결된 회사 제외, 검증 제품 많은 순 → 이름순) */
export function suitableSellers(lead: { categories: string[]; linkedOrgIds: string[] }, sellers: SellerForLead[]): SuitableSeller[] {
  const linked = new Set(lead.linkedOrgIds);
  return sellers
    .filter((s) => !linked.has(s.id))
    .map((s) => {
      const matched = s.products.filter((p) => lead.categories.includes(p.category));
      return {
        id: s.id,
        name: s.name,
        matchedCategories: lead.categories.filter((c) => matched.some((p) => p.category === c)),
        verifiedCount: matched.filter((p) => p.verified).length,
      };
    })
    .filter((s) => s.matchedCategories.length > 0)
    .sort((a, b) => b.verifiedCount - a.verifiedCount || a.name.localeCompare(b.name));
}