"use server";

import { revalidatePath } from "next/cache";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import type { ActionResult } from "@/app/(app)/assessments/actions";
import { requireAdmin } from "@/lib/auth";
import { INVITE_STATUSES, LEAD_STATUSES, planConnection } from "@/lib/domain/leads";
import { CATEGORY_OPTIONS } from "@/lib/domain/types";

const NO_DB: ActionResult = { ok: false, errors: ["데이터베이스가 연결되지 않았습니다."] };
const MISSING: ActionResult = { ok: false, errors: ["접수 건을 찾을 수 없습니다."] };
const INBOX = "/admin/inbox";
const SEGMENT_NAME = "BazaarLink 소개";

export async function setInviteStatus(id: string, status: string): Promise<ActionResult> {
  if (!isDatabaseConfigured) return NO_DB;
  const auth = await requireAdmin();
  if (!auth.ok) return auth;
  const next = INVITE_STATUSES.find((s) => s === status);
  if (!next) return { ok: false, errors: ["알 수 없는 상태입니다."] };
  const { count } = await prisma.inviteRequest.updateMany({ where: { id }, data: { status: next } });
  if (count === 0) return MISSING;
  revalidatePath(INBOX);
  return { ok: true, message: "상태를 바꿨습니다." };
}

export async function setLeadStatus(id: string, status: string): Promise<ActionResult> {
  if (!isDatabaseConfigured) return NO_DB;
  const auth = await requireAdmin();
  if (!auth.ok) return auth;
  const next = LEAD_STATUSES.find((s) => s === status);
  if (!next) return { ok: false, errors: ["알 수 없는 상태입니다."] };
  const { count } = await prisma.buyerLead.updateMany({ where: { id }, data: { status: next } });
  if (count === 0) return MISSING;
  revalidatePath(INBOX);
  return { ok: true, message: "상태를 바꿨습니다." };
}

export async function setAdminNote(kind: "invite" | "lead", id: string, note: string): Promise<ActionResult> {
  if (!isDatabaseConfigured) return NO_DB;
  const auth = await requireAdmin();
  if (!auth.ok) return auth;
  const text = note.trim();
  if (text.length > 1000) return { ok: false, errors: ["메모는 1000자 이내로 적어 주세요."] };
  const data = { adminNote: text || null };
  const { count } =
    kind === "invite"
      ? await prisma.inviteRequest.updateMany({ where: { id }, data })
      : await prisma.buyerLead.updateMany({ where: { id }, data });
  if (count === 0) return MISSING;
  revalidatePath(INBOX);
  return { ok: true, message: "메모를 저장했습니다." };
}

function categoryLabels(values: string[]): string {
  return values.map((v) => CATEGORY_OPTIONS.find((o) => o.value === v)?.ko ?? v).join(", ");
}

/** 바이어 접수를 판매자 회사에 연결: 판매자 회사의 「BazaarLink 소개」 세그먼트에 바이어를 만들거나 같은 회사명 바이어에 잇는다 */
export async function connectLead(leadId: string, organizationId: string): Promise<ActionResult> {
  if (!isDatabaseConfigured) return NO_DB;
  const auth = await requireAdmin();
  if (!auth.ok) return auth;

  const result = await prisma.$transaction(async (tx): Promise<ActionResult> => {
    const lead = await tx.buyerLead.findUnique({ where: { id: leadId } });
    if (!lead) return MISSING;
    const org = await tx.organization.findFirst({
      where: { id: organizationId, type: "SELLER", isDemo: false },
      select: { id: true, name: true },
    });
    if (!org) return { ok: false, errors: ["연결할 판매자 회사를 찾을 수 없습니다."] };

    const [link, existing] = await Promise.all([
      tx.buyerLeadLink.findUnique({ where: { leadId_organizationId: { leadId, organizationId } }, select: { buyerId: true } }),
      tx.buyer.findUnique({ where: { organizationId_companyName: { organizationId, companyName: lead.companyName } }, select: { id: true } }),
    ]);
    const plan = planConnection({ alreadyLinked: !!link, existingBuyerId: existing?.id ?? null, consentShare: !!lead.consentShareAt });
    if (plan.kind === "reject") return { ok: false, errors: [plan.reason] };
    if (plan.kind === "noop") return { ok: true, message: `이미 ${org.name}에 연결된 접수입니다.` };

    let buyerId: string;
    if (plan.kind === "link-existing") buyerId = plan.buyerId;
    else {
      const segment = await tx.buyerSegment.upsert({
        where: { organizationId_name: { organizationId, name: SEGMENT_NAME } },
        update: {},
        create: { organizationId, name: SEGMENT_NAME, channelType: lead.channelType, priority: "A" },
        select: { id: true },
      });
      const notes = [`${SEGMENT_NAME} 바이어`, `관심: ${categoryLabels(lead.categories)}`, lead.conditionNote ? `조건: ${lead.conditionNote}` : null]
        .filter(Boolean)
        .join(" · ");
      const buyer = await tx.buyer.create({
        data: {
          organizationId,
          segmentId: segment.id,
          companyName: lead.companyName,
          contactName: lead.contactName,
          email: lead.email,
          source: SEGMENT_NAME,
          notes,
        },
        select: { id: true },
      });
      buyerId = buyer.id;
    }
    await tx.buyerLeadLink.create({ data: { leadId, organizationId, buyerId } });
    await tx.buyerLead.update({ where: { id: leadId }, data: { status: "CONNECTED" } });
    return { ok: true, message: `${org.name}에 연결했습니다.` };
  });

  if (result.ok) {
    revalidatePath(INBOX);
    revalidatePath("/buyers");
  }
  return result;
}
