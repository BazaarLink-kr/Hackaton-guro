import "server-only";
import { prisma } from "@/lib/prisma";
import { CONSENT_VERSION, type BuyerLeadInput, type InviteRequestInput } from "@/lib/domain/leads";

/** 같은 이메일의 가장 최근 초대 코드 요청 시각 */
export async function lastInviteAt(email: string): Promise<Date | null> {
  const row = await prisma.inviteRequest.findFirst({ where: { email }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  return row?.createdAt ?? null;
}

/** 같은 이메일의 가장 최근 바이어 접수 시각 */
export async function lastLeadAt(email: string): Promise<Date | null> {
  const row = await prisma.buyerLead.findFirst({ where: { email }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  return row?.createdAt ?? null;
}

export async function saveInvite(input: InviteRequestInput, now: Date): Promise<void> {
  await prisma.inviteRequest.create({ data: { ...input, consentAt: now } });
}

export async function saveLead(input: BuyerLeadInput, now: Date): Promise<void> {
  await prisma.buyerLead.create({
    data: { ...input, consentMailAt: now, consentShareAt: now, consentVersion: CONSENT_VERSION, locale: "ja" },
  });
}
