"use client";

import { createBrowserClient } from "@supabase/ssr";

/** 브라우저용 Supabase 클라이언트 (세션은 쿠키에 저장되어 서버와 공유) */
export function createSupabaseBrowserClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
