import { Suspense } from "react";
import { connection } from "next/server";
import { Card, DbNotice, LoadingText } from "@/components/ui";
import { listBuyerSegments } from "@/lib/assessments";
import { isDatabaseConfigured } from "@/lib/prisma";

const CHANNEL_LABEL = {
  WHOLESALE: "도매",
  IMPORT_VENDOR: "수입·유통 벤더",
  OFFLINE_RETAIL: "오프라인 리테일",
  ONLINE_EC: "온라인/EC",
} as const;

const PRIORITY_CLS = {
  A: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  B: "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200",
  C: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
} as const;

export default function BuyersPage() {
  return (
    <>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">바이어 · 세그먼트</h1>
        <p className="text-sm text-zinc-500">
          세그먼트는 이후 발송·회신·전환 데이터를 검증하는 기준 축입니다. (1단계: 조회 전용)
        </p>
      </div>
      <Suspense fallback={<LoadingText />}>
        <SegmentList />
      </Suspense>
    </>
  );
}

async function SegmentList() {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;

  const segments = await listBuyerSegments();
  if (segments.length === 0) {
    return (
      <Card>
        <p className="text-sm text-zinc-500">
          등록된 세그먼트가 없습니다. <code>npm run db:seed</code>로 기본 세그먼트를 추가하세요.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {segments.map((s) => (
        <Card
          key={s.id}
          title={
            <span className="flex items-center gap-2">
              <span className={`rounded px-1.5 text-xs font-bold ${PRIORITY_CLS[s.priority]}`}>{s.priority}</span>
              {s.name}
            </span>
          }
          actions={<span className="text-xs text-zinc-500">{CHANNEL_LABEL[s.channelType]}</span>}
        >
          {s.description && <p className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">{s.description}</p>}
          {s.categoryPreference && <p className="mb-3 text-xs text-zinc-500">선호 카테고리: {s.categoryPreference}</p>}
          {s.buyers.length === 0 ? (
            <p className="text-xs text-zinc-400">바이어 없음</p>
          ) : (
            <ul className="flex flex-col gap-1.5 text-sm">
              {s.buyers.map((b) => (
                <li key={b.id} className="rounded-md bg-zinc-50 px-3 py-2 dark:bg-zinc-800/50">
                  <span className="font-medium">{b.companyName}</span>
                  {b.companyNameJa && <span className="ml-2 text-xs text-zinc-500">{b.companyNameJa}</span>}
                  <span className="block text-xs text-zinc-500">
                    {[b.region, b.source && `출처: ${b.source}`, b.notes].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ))}
    </div>
  );
}
