import { describe, expect, it } from "vitest";
import { matchReplies, normalizeSubject, replySnippet, type IncomingMail, type PendingOutreach } from "./reply-match";

const d = (s: string) => new Date(s);
const mail = (p: Partial<IncomingMail>): IncomingMail => ({
  messageId: "<m@x>",
  from: "buyer@example.jp",
  subject: "Re: 【ご提案】テスト美容液のご紹介",
  date: d("2026-12-10T03:00:00Z"),
  snippet: "",
  ...p,
});
const sent = (p: Partial<PendingOutreach>): PendingOutreach => ({
  id: "o1",
  buyerEmail: "buyer@example.jp",
  subject: "【ご提案】テスト美容液のご紹介",
  sentAt: d("2026-12-09T03:00:00Z"),
  ...p,
});

describe("normalizeSubject", () => {
  it("Re:/RE：/返信:/[外部] 접두어 제거", () => {
    expect(normalizeSubject("RE： Re: [外部] 【ご提案】A  B")).toBe("【ご提案】a b");
    expect(normalizeSubject("返信: 【ご提案】A")).toBe("【ご提案】a");
  });
});

describe("matchReplies", () => {
  it("보낸 사람 주소가 같으면 매칭 (대소문자 무시)", () => {
    const r = matchReplies([mail({ from: "Buyer@Example.JP" })], [sent({})]);
    expect(r.map((m) => m.outreachId)).toEqual(["o1"]);
  });

  it("다른 주소·발송 전 메일은 무시", () => {
    expect(matchReplies([mail({ from: "other@example.jp" })], [sent({})])).toEqual([]);
    expect(matchReplies([mail({ date: d("2026-12-01T00:00:00Z") })], [sent({})])).toEqual([]);
  });

  it("같은 바이어에 제안이 여러 건이면 제목이 이어지는 쪽 우선", () => {
    const r = matchReplies(
      [mail({ subject: "Re: 【ご提案】別の製品のご紹介" })],
      [sent({ id: "a" }), sent({ id: "b", subject: "【ご提案】別の製品のご紹介", sentAt: d("2026-12-08T00:00:00Z") })],
    );
    expect(r[0].outreachId).toBe("b");
  });

  it("제목이 안 맞으면 수신 전 가장 최근 발송 건", () => {
    const r = matchReplies(
      [mail({ subject: "ご連絡ありがとうございます" })],
      [sent({ id: "old", sentAt: d("2026-12-01T00:00:00Z") }), sent({ id: "new", sentAt: d("2026-12-09T00:00:00Z") })],
    );
    expect(r[0].outreachId).toBe("new");
  });

  it("제안 1건엔 첫 회신만, 두 번째 회신은 다음 미회신 제안으로", () => {
    const r = matchReplies(
      [mail({ messageId: "<2>", date: d("2026-12-11T00:00:00Z") }), mail({ messageId: "<1>" })],
      [sent({ id: "only" })],
    );
    expect(r).toHaveLength(1);
    expect(r[0].mail.messageId).toBe("<1>");
  });

  it("발송 기록이 실제보다 늦게 눌린 경우(3일 이내) 허용", () => {
    const r = matchReplies([mail({ date: d("2026-12-08T00:00:00Z") })], [sent({})]);
    expect(r).toHaveLength(1);
  });
});

describe("replySnippet", () => {
  it("인용부 앞까지만, 길이 제한", () => {
    const text = "サンプルをお願いします。\n担当 山田\n\n2026年12月9日(水) 12:00 Kim <a@b.c>:\n> 元のメール";
    expect(replySnippet(text)).toBe("サンプルをお願いします。\n担当 山田");
    expect(replySnippet("On Tue, Kim wrote:\n> x")).toBe("");
    expect(replySnippet("あ".repeat(400))).toHaveLength(301);
  });
});
