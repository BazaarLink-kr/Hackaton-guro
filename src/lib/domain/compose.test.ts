import { describe, expect, it } from "vitest";
import { findPlaceholders, gmailComposeUrl, mailtoUrl } from "./compose";

const mail = { to: "buyer@example.jp", subject: "【ご提案】テスト & 100%", body: "1行目\n2行目" };

describe("compose links", () => {
  it("Gmail 작성 창 URL: 수신자·제목·본문이 그대로 복원된다", () => {
    const u = new URL(gmailComposeUrl(mail));
    expect(u.origin + u.pathname).toBe("https://mail.google.com/mail/");
    expect(u.searchParams.get("view")).toBe("cm");
    expect(u.searchParams.get("to")).toBe(mail.to);
    expect(u.searchParams.get("su")).toBe(mail.subject);
    expect(u.searchParams.get("body")).toBe(mail.body);
    expect(u.search).not.toContain("+");
  });

  it("mailto: CRLF 줄바꿈과 특수문자 인코딩", () => {
    const u = mailtoUrl(mail);
    expect(u.startsWith("mailto:buyer@example.jp?subject=")).toBe(true);
    expect(u).toContain("%0D%0A");
    expect(u).toContain("%26%20100%25");
    expect(decodeURIComponent(u.split("&body=")[1])).toBe("1行目\r\n2行目");
  });

  it("수신자 없이도 작성 창을 연다", () => {
    expect(mailtoUrl({ ...mail, to: null }).startsWith("mailto:?subject=")).toBe(true);
    expect(new URL(gmailComposeUrl({ ...mail, to: null })).searchParams.has("to")).toBe(false);
  });

  it("남은 플레이스홀더 검출 (제목의 【ご提案】는 실제 문구라 제외 대상 아님 → 호출 측에서 본문만 검사)", () => {
    expect(findPlaceholders("【会社名】の【担当者名】\n【会社名】")).toEqual(["【会社名】", "【担当者名】"]);
    expect(findPlaceholders("問題なし")).toEqual([]);
  });
});
