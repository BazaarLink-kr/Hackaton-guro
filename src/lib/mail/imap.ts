import "server-only";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { replySnippet, type IncomingMail } from "@/lib/domain/reply-match";

/**
 * Gmail 받은편지함(IMAP)에서 특정 발신자들의 메일을 읽기 전용으로 가져온다.
 * 자격 증명은 환경 변수로만 받는다: IMAP_USER, IMAP_PASSWORD(Gmail 앱 비밀번호), IMAP_HOST(기본 imap.gmail.com)
 */
const env = () => ({
  host: process.env.IMAP_HOST?.trim() || "imap.gmail.com",
  user: process.env.IMAP_USER?.trim() ?? "",
  // 앱 비밀번호는 "abcd efgh ijkl mnop"처럼 띄어 표시되므로 공백 제거
  pass: (process.env.IMAP_PASSWORD ?? "").replace(/\s+/g, ""),
});

export const isImapConfigured = () => {
  const e = env();
  return e.user.length > 0 && e.pass.length > 0;
};

export class ImapError extends Error {}

const MAX_MESSAGES = 200;
const SOURCE_BYTES = 64 * 1024; // 본문 앞부분만 (첨부 다운로드 방지)
const FROM_CHUNK = 20;

export async function fetchMailsFrom(senders: string[], since: Date): Promise<IncomingMail[]> {
  const { host, user, pass } = env();
  if (!user || !pass) throw new ImapError("IMAP 설정이 없습니다. IMAP_USER·IMAP_PASSWORD 환경 변수를 등록하세요.");
  const from = [...new Set(senders.map((s) => s.trim().toLowerCase()).filter(Boolean))];
  if (from.length === 0) return [];

  const client = new ImapFlow({
    host,
    port: 993,
    secure: true,
    auth: { user, pass },
    logger: false,
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });

  try {
    await client.connect();
  } catch (e) {
    const auth = e instanceof Error && /auth|credential|login|invalid/i.test(`${e.message} ${(e as { responseText?: string }).responseText ?? ""}`);
    throw new ImapError(
      auth
        ? "Gmail 로그인 실패: IMAP_USER와 앱 비밀번호(16자리)를 확인하세요."
        : "Gmail IMAP 서버에 연결하지 못했습니다.",
    );
  }

  const mails: IncomingMail[] = [];
  try {
    const lock = await client.getMailboxLock("INBOX", { readOnly: true });
    try {
      const uids = new Set<number>();
      for (let i = 0; i < from.length; i += FROM_CHUNK) {
        const chunk = from.slice(i, i + FROM_CHUNK);
        const query = chunk.length === 1 ? { since, from: chunk[0] } : { since, or: chunk.map((f) => ({ from: f })) };
        const found = await client.search(query, { uid: true });
        for (const uid of found || []) uids.add(uid);
      }
      // 최신 메일 우선으로 상한 적용
      const list = [...uids].sort((a, b) => b - a).slice(0, MAX_MESSAGES);
      if (list.length === 0) return [];

      for await (const msg of client.fetch(
        list,
        { uid: true, envelope: true, source: { maxLength: SOURCE_BYTES } },
        { uid: true },
      )) {
        const env = msg.envelope;
        const address = env?.from?.[0]?.address?.toLowerCase();
        // Gmail FROM 검색은 부분 일치라 정확히 같은 주소만 남김
        if (!address || !from.includes(address)) continue;
        let snippet = "";
        if (msg.source) {
          try {
            const parsed = await simpleParser(msg.source);
            snippet = replySnippet(parsed.text ?? "");
          } catch {
            snippet = "";
          }
        }
        const date = env?.date ? new Date(env.date) : null;
        mails.push({
          messageId: env?.messageId ?? null,
          from: address,
          subject: env?.subject ?? "",
          date: date && !Number.isNaN(date.getTime()) ? date : new Date(),
          snippet,
        });
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => client.close());
  }
  return mails;
}
