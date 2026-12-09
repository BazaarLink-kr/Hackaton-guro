/**
 * 받은편지함 메일 ↔ 발송한 제안(OutreachLog) 매칭 (순수 함수).
 * - 보낸 사람 주소가 바이어 이메일과 정확히 같아야 함 (대소문자 무시)
 * - 같은 바이어에게 제안이 여러 건이면: 제목이 이어지는 제안 우선, 없으면 메일 수신 전 가장 최근 발송 건
 * - 제안 1건당 첫 회신 1통만, 메일 1통은 제안 1건에만 기록
 */
export type IncomingMail = {
  messageId: string | null;
  from: string;
  subject: string;
  date: Date;
  snippet: string;
};

export type PendingOutreach = {
  id: string;
  buyerEmail: string;
  subject: string;
  sentAt: Date;
};

export type ReplyMatch = { outreachId: string; mail: IncomingMail };

/** 발송 기록 시각이 실제 발송보다 늦게 눌렸을 수 있어 허용하는 여유 */
export const SENT_AT_SKEW_MS = 3 * 86_400_000;

const PREFIX = /^\s*((re|fw|fwd|aw|sv|答复|回复|返信|転送)\s*(\[\d+\])?\s*[:：]\s*|\[[^\]]*\]\s*)+/i;

/** "Re: RE: [外部] 【ご提案】…" → "【ご提案】…" (공백 정리) */
export function normalizeSubject(s: string): string {
  return s.replace(PREFIX, "").replace(/\s+/g, " ").trim().toLowerCase();
}

const sameSubject = (mail: string, sent: string) => {
  const a = normalizeSubject(mail);
  const b = normalizeSubject(sent);
  return a.length > 0 && b.length > 0 && (a === b || a.includes(b) || b.includes(a));
};

export function matchReplies(mails: IncomingMail[], outreaches: PendingOutreach[]): ReplyMatch[] {
  const used = new Set<string>();
  const out: ReplyMatch[] = [];
  const sorted = [...mails].sort((a, b) => a.date.getTime() - b.date.getTime());

  for (const mail of sorted) {
    const from = mail.from.trim().toLowerCase();
    const candidates = outreaches.filter(
      (o) =>
        !used.has(o.id) &&
        o.buyerEmail.trim().toLowerCase() === from &&
        o.sentAt.getTime() - SENT_AT_SKEW_MS <= mail.date.getTime(),
    );
    if (candidates.length === 0) continue;

    const bySubject = candidates.filter((o) => sameSubject(mail.subject, o.subject));
    const pool = bySubject.length ? bySubject : candidates;
    // 메일 수신 전 발송된 것 중 가장 최근, 없으면(여유 구간) 가장 이른 것
    const before = pool.filter((o) => o.sentAt <= mail.date).sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime());
    const pick = before[0] ?? [...pool].sort((a, b) => a.sentAt.getTime() - b.sentAt.getTime())[0];

    used.add(pick.id);
    out.push({ outreachId: pick.id, mail });
  }
  return out;
}

/** 회신 본문에서 인용부(> …, "On … wrote:", 日本語 引用 헤더 등) 앞까지만 남겨 짧게 */
export function replySnippet(text: string, max = 300): string {
  const lines: string[] = [];
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (
      /^>/.test(line) ||
      /^-{2,}\s*(original message|元のメッセージ|転送されたメッセージ)/i.test(line) ||
      /^On .+wrote:\s*$/i.test(line) ||
      /(wrote|のメッセージ|書きました)[:：]\s*$/.test(line) ||
      /^\d{4}年\d{1,2}月\d{1,2}日.*[:：]\s*$/.test(line)
    )
      break;
    lines.push(line);
  }
  const s = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return s.length > max ? `${s.slice(0, max)}…` : s;
}
