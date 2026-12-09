/**
 * 메일 작성 창을 "발송 직전" 상태로 여는 링크 생성 (발송은 사용자가 메일러에서 직접).
 * - Gmail: 웹 작성 창 (mail.google.com/mail/?view=cm)
 * - mailto: OS 기본 메일 앱 (Thunderbird, Outlook 등)
 */
export type ComposeMail = { to: string | null; subject: string; body: string };

/** RFC 6068: 본문 줄바꿈은 CRLF */
const crlf = (s: string) => s.replace(/\r?\n/g, "\r\n");

export function gmailComposeUrl({ to, subject, body }: ComposeMail): string {
  const q = new URLSearchParams({ view: "cm", fs: "1", su: subject, body });
  if (to) q.set("to", to);
  return `https://mail.google.com/mail/?${q.toString().replace(/\+/g, "%20")}`;
}

export function mailtoUrl({ to, subject, body }: ComposeMail): string {
  const enc = encodeURIComponent;
  return `mailto:${to ? enc(to).replace(/%40/g, "@") : ""}?subject=${enc(subject)}&body=${enc(crlf(body))}`;
}

/** 발송 전 확인: 남아 있는 【】 플레이스홀더 */
export const findPlaceholders = (text: string) => [...new Set(text.match(/【[^】]+】/g) ?? [])];
