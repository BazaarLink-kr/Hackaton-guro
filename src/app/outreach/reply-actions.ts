"use server";

import { syncReplies, type ReplySyncResult } from "@/lib/reply-sync";

/** 홈 [회신 확인] 버튼: Gmail 받은편지함에서 바이어 회신을 찾아 기록 */
export async function checkReplies(): Promise<ReplySyncResult> {
  return syncReplies();
}
