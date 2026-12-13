"use server";

import { getSessionContext } from "@/lib/auth";
import { DEMO_READONLY_MESSAGE } from "@/lib/domain/access";
import type { ReplySyncResult } from "@/lib/reply-sync";

/**
 * 홈 [회신 확인] 버튼: Gmail 받은편지함에서 바이어 회신을 찾아 기록.
 * 메일함은 아직 하나(데모 회사용)뿐이라 회사별 메일함 연결 전까지 다른 회사는 수동 입력으로 안내한다.
 */
export async function checkReplies(): Promise<ReplySyncResult> {
  const ctx = await getSessionContext();
  if (ctx.isDemo) return { ok: false, error: DEMO_READONLY_MESSAGE };
  return { ok: false, error: "회사별 메일함 연결은 준비 중입니다. 지금은 제안 기록에서 회신을 직접 입력해 주세요." };
}
