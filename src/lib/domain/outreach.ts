import { z } from "zod";

export const SEND_STATUSES = ["DRAFT_READY", "SENT"] as const;
export const REPLY_STATUSES = ["UNKNOWN", "NO_REPLY", "WAITING", "REPLIED"] as const;
export const FOLLOW_UP_STATUSES = ["NEEDED", "DONE", "ON_HOLD", "NEEDS_INFO"] as const;

export type SendStatus = (typeof SEND_STATUSES)[number];
export type ReplyStatus = (typeof REPLY_STATUSES)[number];
export type FollowUpStatus = (typeof FOLLOW_UP_STATUSES)[number];

export const SEND_LABEL: Record<SendStatus, string> = { DRAFT_READY: "초안 준비", SENT: "발송 기록됨" };
export const REPLY_LABEL: Record<ReplyStatus, string> = {
  UNKNOWN: "미입력",
  NO_REPLY: "미회신",
  WAITING: "회신 대기",
  REPLIED: "회신 수신",
};
export const FOLLOW_UP_LABEL: Record<FollowUpStatus, string> = {
  NEEDED: "신규 제안 필요",
  DONE: "완료",
  ON_HOLD: "보류",
  NEEDS_INFO: "보완 필요",
};

// ───────── 4단계: 바이어 반응 (회신 수신 여부와 별개로 사람이 판정) ─────────

export const RESPONSE_TYPES = ["INTERESTED", "SAMPLE_REQUESTED", "DECLINED", "NO_RESPONSE"] as const;
export type ResponseType = (typeof RESPONSE_TYPES)[number];
export const RESPONSE_LABEL: Record<ResponseType, string> = {
  INTERESTED: "관심",
  SAMPLE_REQUESTED: "샘플·자료 요청",
  DECLINED: "거절·보류",
  NO_RESPONSE: "무응답",
};

/** spec 4단계 발송·회신 상태 — 저장 필드(sendStatus·replyStatus·responseType)에서 파생 */
export const OUTREACH_STAGES = [
  "NOT_SENT",
  "SENT",
  "REPLIED_UNCLASSIFIED",
  "REPLIED_INTERESTED",
  "SAMPLE_REQUESTED",
  "DECLINED",
  "NO_RESPONSE",
] as const;
export type OutreachStage = (typeof OUTREACH_STAGES)[number];
export const STAGE_LABEL: Record<OutreachStage, string> = {
  NOT_SENT: "미발송",
  SENT: "발송·응답 대기",
  REPLIED_UNCLASSIFIED: "회신 (반응 미분류)",
  REPLIED_INTERESTED: "회신 · 관심",
  SAMPLE_REQUESTED: "샘플·자료 요청",
  DECLINED: "거절·보류",
  NO_RESPONSE: "무응답",
};

export type StageInput = { sendStatus: SendStatus; replyStatus: ReplyStatus; responseType?: ResponseType | null };

export function deriveOutreachStage(o: StageInput): OutreachStage {
  if (o.sendStatus !== "SENT") return "NOT_SENT";
  switch (o.responseType) {
    case "INTERESTED":
      return "REPLIED_INTERESTED";
    case "SAMPLE_REQUESTED":
      return "SAMPLE_REQUESTED";
    case "DECLINED":
      return "DECLINED";
    case "NO_RESPONSE":
      return "NO_RESPONSE";
  }
  if (o.replyStatus === "REPLIED") return "REPLIED_UNCLASSIFIED";
  if (o.replyStatus === "NO_REPLY") return "NO_RESPONSE";
  return "SENT";
}

/** 반응을 고르면 회신 상태도 맞춰 준다 (관심·샘플·거절 = 회신 수신, 무응답 = 미회신) */
export function replyStatusForResponse(r: ResponseType | null): ReplyStatus | undefined {
  if (r === "NO_RESPONSE") return "NO_REPLY";
  if (r) return "REPLIED";
  return undefined;
}

/** 다음 액션 일자가 오늘(YYYY-MM-DD) 이전·당일이고 종료(거절) 상태가 아니면 처리 대상 */
export function isActionDue(o: StageInput & { nextActionDate?: string | null }, today: string): boolean {
  return !!o.nextActionDate && o.nextActionDate <= today && deriveOutreachStage(o) !== "DECLINED";
}

export const CHANNEL_TYPES = [
  "WHOLESALER",
  "DISTRIBUTOR_TRADER",
  "RETAIL_VARIETY_DRUG",
  "EC_PLATFORM",
  "OTHER",
] as const;
export const PRIORITIES = ["A", "B", "C"] as const;
export type ChannelType = (typeof CHANNEL_TYPES)[number];
export type Priority = (typeof PRIORITIES)[number];

export const CHANNEL_LABEL: Record<ChannelType, string> = {
  WHOLESALER: "도매",
  DISTRIBUTOR_TRADER: "수입·유통 상사",
  RETAIL_VARIETY_DRUG: "버라이어티·드럭스토어",
  EC_PLATFORM: "EC 플랫폼",
  OTHER: "기타",
};

export type OutreachKpiInput = {
  sendStatus: SendStatus;
  replyStatus: ReplyStatus;
  followUpStatus: FollowUpStatus | null;
  responseType?: ResponseType | null;
  /** YYYY-MM-DD */
  nextActionDate?: string | null;
};

export type DashboardKpi = {
  assessmentCount: number;
  /** 평가 0건이면 null ("—" 표시) */
  avgScore: number | null;
  sentCount: number;
  repliedCount: number;
  /** 발송 기록됐지만 회신 수신이 아닌 건 (미회신·회신 대기·미입력) */
  awaitingCount: number;
  followUpNeededCount: number;
  /** 반응: 관심 / 샘플·자료 요청 / 거절·보류 */
  interestedCount: number;
  sampleRequestedCount: number;
  declinedCount: number;
  /** 다음 액션 일자가 오늘까지인 건 */
  actionDueCount: number;
};

export function computeKpi(scores: number[], outreaches: OutreachKpiInput[], today = ""): DashboardKpi {
  const sent = outreaches.filter((o) => o.sendStatus === "SENT");
  const stages = outreaches.map(deriveOutreachStage);
  const stageCount = (s: OutreachStage) => stages.filter((x) => x === s).length;
  return {
    assessmentCount: scores.length,
    avgScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    sentCount: sent.length,
    repliedCount: outreaches.filter((o) => o.replyStatus === "REPLIED").length,
    awaitingCount: sent.filter((o) => o.replyStatus !== "REPLIED").length,
    followUpNeededCount: outreaches.filter((o) => o.followUpStatus === "NEEDED").length,
    interestedCount: stageCount("REPLIED_INTERESTED"),
    sampleRequestedCount: stageCount("SAMPLE_REQUESTED"),
    declinedCount: stageCount("DECLINED"),
    actionDueCount: today ? outreaches.filter((o) => isActionDue(o, today)).length : 0,
  };
}

// ───────── 입력 스키마 ─────────

const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

export const buyerSchema = z.object({
  companyName: z.string().trim().min(1, "회사명을 입력하세요.").max(200),
  companyNameJa: optText(200),
  segmentId: z.string().min(1, "세그먼트를 선택하세요."),
  contactName: optText(100),
  email: z
    .string()
    .trim()
    .max(200)
    .nullish()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "이메일 형식을 확인하세요."),
  website: optText(300),
  region: optText(100),
  source: optText(200),
  notes: optText(2000),
});
export type BuyerFormInput = z.input<typeof buyerSchema>;

export const segmentSchema = z.object({
  name: z.string().trim().min(1, "세그먼트 이름을 입력하세요.").max(100),
  channelType: z.enum(CHANNEL_TYPES, "채널 유형을 선택하세요."),
  priority: z.enum(PRIORITIES, "우선순위를 선택하세요."),
  categoryPreference: optText(200),
  description: optText(500),
  targetFitNote: optText(1000),
});
export type SegmentFormInput = z.input<typeof segmentSchema>;

export const outreachCreateSchema = z.object({
  assessmentId: z.string().min(1),
  buyerId: z.string().min(1, "바이어를 선택하세요."),
  sendStatus: z.enum(SEND_STATUSES),
  notes: optText(2000),
});

export const outreachUpdateSchema = z.object({
  id: z.string().min(1),
  sendStatus: z.enum(SEND_STATUSES).optional(),
  replyStatus: z.enum(REPLY_STATUSES).optional(),
  followUpStatus: z.enum(FOLLOW_UP_STATUSES).nullable().optional(),
  responseType: z.enum(RESPONSE_TYPES).nullable().optional(),
  nextActionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
});
