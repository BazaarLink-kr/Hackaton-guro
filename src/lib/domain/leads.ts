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
