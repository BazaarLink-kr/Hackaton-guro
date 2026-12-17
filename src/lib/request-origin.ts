import "server-only";
import { headers } from "next/headers";

/** 요청 호스트 기준 사이트 주소 (메일 링크·OAuth 복귀·제품 시트 링크). 배포·로컬 모두 동작 */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
