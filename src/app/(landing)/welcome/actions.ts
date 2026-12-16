"use server";

import { buyerLeadSchema, inviteFieldErrorKo, inviteRequestSchema, isRecentDuplicate, leadFieldErrorJa } from "@/lib/domain/leads";
import { lastInviteAt, lastLeadAt, saveInvite, saveLead } from "@/lib/leads-store";
import { isDatabaseConfigured } from "@/lib/prisma";
import { verifyTurnstile } from "@/lib/turnstile-verify";

/** fields: 입력 검사에서 걸린 필드 이름 — 단계별 화면이 그 단계로 돌아가는 데 쓴다 */
export type LeadFormState = { status: "idle" | "done" | "error"; errors: string[]; fields: string[] };

const DONE: LeadFormState = { status: "done", errors: [], fields: [] };
const fail = (errors: string[], fields: string[] = []): LeadFormState => ({ status: "error", errors: [...new Set(errors)], fields: [...new Set(fields)] });
const issueFields = (issues: { path: PropertyKey[] }[]) => issues.map((i) => String(i.path[0] ?? ""));
const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : undefined;
};

/**
 * 안내 페이지 공개 폼 공통 순서: honeypot → 보안 확인 → 입력 검사 → 24시간 중복 무시 → 저장.
 * honeypot·중복은 저장하지 않아도 성공 화면을 보여 준다 (봇·재제출에 단서를 주지 않음).
 */
export async function submitInviteRequest(_: LeadFormState, fd: FormData): Promise<LeadFormState> {
  if (!isDatabaseConfigured) return fail(["잠시 후 다시 시도해 주세요."]);
  if (str(fd, "website")) return DONE;
  if (!(await verifyTurnstile(str(fd, "captchaToken") ?? ""))) return fail(["보안 확인을 다시 해 주세요."]);

  const parsed = inviteRequestSchema.safeParse({
    companyName: str(fd, "companyName"),
    contactName: str(fd, "contactName"),
    email: str(fd, "email"),
    phone: str(fd, "phone"),
    sellerKind: str(fd, "sellerKind"),
    message: str(fd, "message"),
    consent: str(fd, "consent"),
  });
  if (!parsed.success) return fail(parsed.error.issues.map((i) => inviteFieldErrorKo(String(i.path[0] ?? ""))), issueFields(parsed.error.issues));

  const now = new Date();
  try {
    if (isRecentDuplicate(await lastInviteAt(parsed.data.email), now)) return DONE;
    await saveInvite(parsed.data, now);
  } catch (e) {
    console.error("invite request save failed", e);
    return fail(["저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."]);
  }
  return DONE;
}

export async function submitBuyerLead(_: LeadFormState, fd: FormData): Promise<LeadFormState> {
  if (!isDatabaseConfigured) return fail(["しばらくしてから再度お試しください。"]);
  if (str(fd, "website")) return DONE;
  if (!(await verifyTurnstile(str(fd, "captchaToken") ?? ""))) return fail(["セキュリティ確認をもう一度お願いします。"]);

  const parsed = buyerLeadSchema.safeParse({
    companyName: str(fd, "companyName"),
    contactName: str(fd, "contactName"),
    email: str(fd, "email"),
    phone: str(fd, "phone"),
    channelType: str(fd, "channelType"),
    categories: fd.getAll("categories").filter((v): v is string => typeof v === "string"),
    conditionNote: str(fd, "conditionNote"),
    consentMail: str(fd, "consentMail"),
    consentShare: str(fd, "consentShare"),
  });
  if (!parsed.success) return fail(parsed.error.issues.map((i) => leadFieldErrorJa(String(i.path[0] ?? ""))), issueFields(parsed.error.issues));

  const now = new Date();
  try {
    if (isRecentDuplicate(await lastLeadAt(parsed.data.email), now)) return DONE;
    await saveLead(parsed.data, now);
  } catch (e) {
    console.error("buyer lead save failed", e);
    return fail(["保存中にエラーが発生しました。しばらくしてから再度お試しください。"]);
  }
  return DONE;
}
