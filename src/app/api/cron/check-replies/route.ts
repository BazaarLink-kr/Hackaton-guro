import { syncReplies } from "@/lib/reply-sync";

/**
 * Vercel Cron(하루 1회, vercel.json)이 호출하는 회신 자동 확인.
 * Vercel은 CRON_SECRET이 설정돼 있으면 `Authorization: Bearer <CRON_SECRET>`을 붙여 호출한다.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const r = await syncReplies();
  // 응답에는 건수만 (회신 내용은 DB에만)
  return Response.json(
    r.ok ? { ok: true, pending: r.pending, scanned: r.scanned, recorded: r.recorded.length } : r,
    { status: r.ok ? 200 : 500 },
  );
}
