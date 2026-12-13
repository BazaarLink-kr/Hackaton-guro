import "server-only";
import { revalidatePath } from "next/cache";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { fetchMailsFrom, ImapError, isImapConfigured } from "@/lib/mail/imap";
import { matchReplies, SENT_AT_SKEW_MS } from "@/lib/domain/reply-match";
import { DEMO_ORG_ID } from "@/lib/domain/access";
import { outreachScope } from "@/lib/org-scope";

export type ReplySyncResult =
  | { ok: true; pending: number; scanned: number; recorded: { buyer: string; subject: string }[] }
  | { ok: false; error: string };

/**
 * 발송 완료(SENT)이고 아직 회신 수신이 아닌 제안에 대해, 바이어 이메일로 온 메일을 받은편지함에서 찾아
 * 회신 수신(REPLIED)으로 기록한다. 이미 기록된 메일(Message-ID)은 다시 쓰지 않는다.
 */
export async function syncReplies(): Promise<ReplySyncResult> {
  if (!isDatabaseConfigured) return { ok: false, error: "DB가 연결되지 않았습니다." };
  if (!isImapConfigured())
    return { ok: false, error: "IMAP 설정이 없습니다. IMAP_USER·IMAP_PASSWORD(Gmail 앱 비밀번호)를 등록하세요." };

  const pending = await prisma.outreachLog.findMany({
    // 메일함이 하나(데모 회사용)뿐이므로 데모 회사의 제안만 대상 (회사별 메일함은 이후 단계)
    where: {
      ...outreachScope(DEMO_ORG_ID),
      sendStatus: "SENT",
      replyStatus: { not: "REPLIED" },
      sentAt: { not: null },
      buyer: { email: { not: null }, organizationId: DEMO_ORG_ID },
    },
    select: { id: true, subject: true, sentAt: true, buyer: { select: { email: true, companyName: true } } },
  });
  if (pending.length === 0) return { ok: true, pending: 0, scanned: 0, recorded: [] };

  const since = new Date(Math.min(...pending.map((o) => o.sentAt!.getTime())) - SENT_AT_SKEW_MS);
  let mails;
  try {
    mails = await fetchMailsFrom(
      pending.map((o) => o.buyer.email!),
      since,
    );
  } catch (e) {
    return { ok: false, error: e instanceof ImapError ? e.message : "받은편지함을 읽는 중 오류가 발생했습니다." };
  }

  // 이미 다른 제안에 기록된 메일은 제외
  const ids = mails.map((m) => m.messageId).filter((x): x is string => !!x);
  const usedIds = ids.length
    ? new Set(
        (
          await prisma.outreachLog.findMany({
            where: { replyMessageId: { in: ids } },
            select: { replyMessageId: true },
          })
        ).map((r) => r.replyMessageId),
      )
    : new Set<string | null>();
  const fresh = mails.filter((m) => !m.messageId || !usedIds.has(m.messageId));

  const matches = matchReplies(
    fresh,
    pending.map((o) => ({ id: o.id, buyerEmail: o.buyer.email!, subject: o.subject, sentAt: o.sentAt! })),
  );

  const recorded: { buyer: string; subject: string }[] = [];
  for (const { outreachId, mail } of matches) {
    // 동시에 수동으로 바뀐 경우를 대비해 조건부 업데이트
    const r = await prisma.outreachLog.updateMany({
      where: { id: outreachId, replyStatus: { not: "REPLIED" } },
      data: {
        replyStatus: "REPLIED",
        repliedAt: mail.date,
        replyFrom: mail.from,
        replySubject: mail.subject.slice(0, 500),
        replySnippet: mail.snippet || null,
        replyMessageId: mail.messageId,
      },
    });
    if (r.count > 0) {
      const o = pending.find((p) => p.id === outreachId)!;
      recorded.push({ buyer: o.buyer.companyName, subject: mail.subject });
    }
  }

  if (recorded.length) revalidatePath("/", "layout");
  return { ok: true, pending: pending.length, scanned: mails.length, recorded };
}
