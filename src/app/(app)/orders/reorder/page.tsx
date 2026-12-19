import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ReorderTable, reorderCycles } from "@/components/reorder-table";
import { StageSteps } from "@/components/stage-steps";
import { Card, DbNotice, LoadingText, PageTitle } from "@/components/ui";
import { kstDate } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { listOrders } from "@/lib/deals";
import { REORDER_LABEL, type ReorderStatus } from "@/lib/domain/reorder";
import { isDatabaseConfigured } from "@/lib/prisma";

const ORDER: ReorderStatus[] = ["DUE", "UPCOMING", "OK", "NEED_DATA"];
const TONE: Record<ReorderStatus, string> = {
  DUE: "text-red-600",
  UPCOMING: "text-amber-700 dark:text-amber-400",
  OK: "text-emerald-700 dark:text-emerald-400",
  NEED_DATA: "text-zinc-500",
};

export default function ReorderPage() {
  return (
    <>
      <StageSteps stage="deal" current="reorder" />
      <PageTitle
        title="다시 주문"
        desc="바이어×제품별 발주 이력으로 재발주 간격과 다음 예상일을 계산합니다. 예상일이 지났거나 다가온 순으로 보여 줍니다."
      />
      <Suspense fallback={<LoadingText />}>
        <Reorders />
      </Suspense>
    </>
  );
}

async function Reorders() {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
  const cycles = reorderCycles(await listOrders(orgId), kstDate(new Date()));

  if (cycles.length === 0) {
    return (
      <Card>
        <p className="py-6 text-center text-sm text-zinc-500">
          아직 발주 기록이 없습니다. 발주가 쌓이면 바이어×제품별 재발주 주기를 계산합니다.{" "}
          <Link href="/orders" className="underline">
            발주·회수
          </Link>
        </p>
      </Card>
    );
  }

  const count = (s: ReorderStatus) => cycles.filter((c) => c.cycle.status === s).length;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ORDER.map((s) => (
          <div key={s} className="rounded-2xl border border-zinc-200 bg-panel p-4 dark:border-zinc-800">
            <p className="text-xs text-zinc-500">{REORDER_LABEL[s]}</p>
            <p className={`mt-1 text-2xl font-bold tabular-nums ${count(s) ? TONE[s] : "text-zinc-400"}`}>{count(s)}</p>
          </div>
        ))}
      </div>
      <Card title="재발주 주기" subtitle="바이어×제품별 발주 이력에서 계산 — 리마인드가 급한 순">
        <ReorderTable cycles={cycles} />
      </Card>
    </>
  );
}
