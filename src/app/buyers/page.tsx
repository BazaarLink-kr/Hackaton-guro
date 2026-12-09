import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Card, DbNotice, LoadingText, pillPrimary, pillSecondary } from "@/components/ui";
import { listBuyerSegments } from "@/lib/assessments";
import { CHANNEL_LABEL, CHANNEL_TYPES, PRIORITIES, type ChannelType, type Priority } from "@/lib/domain/outreach";
import { isDatabaseConfigured } from "@/lib/prisma";

const PRIORITY_CLS = {
  A: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  B: "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200",
  C: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
} as const;

type Props = PageProps<"/buyers">;

export default function BuyersPage({ searchParams }: Props) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-tight">바이어 관리</h1>
          <p className="text-sm text-zinc-500">
            세그먼트는 이후 발송·회신·전환 데이터를 검증하는 기준 축입니다. 바이어를 선택해 제안을 작성할 수 있습니다.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/buyers/import" className={pillSecondary}>
            CSV 일괄 등록
          </Link>
          <Link href="/buyers/new" className={pillPrimary}>
            + 바이어 등록
          </Link>
        </div>
      </div>
      <Suspense fallback={<LoadingText />}>
        <SegmentList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SegmentList({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;

  const sp = await searchParams;
  const channel = CHANNEL_TYPES.find((c) => c === sp.channel) as ChannelType | undefined;
  const priority = PRIORITIES.find((p) => p === sp.priority) as Priority | undefined;
  const segments = await listBuyerSegments({ channel, priority });
  const buyerCount = segments.reduce((n, s) => n + s.buyers.length, 0);

  const href = (next: { channel?: string; priority?: string }) => {
    const q = new URLSearchParams();
    const c = "channel" in next ? next.channel : channel;
    const p = "priority" in next ? next.priority : priority;
    if (c) q.set("channel", c);
    if (p) q.set("priority", p);
    const s = q.toString();
    return s ? `/buyers?${s}` : "/buyers";
  };

  return (
    <>
      <div className="flex flex-col gap-2 text-sm">
        <FilterRow label="채널">
          <Chip href={href({ channel: undefined })} active={!channel}>
            전체
          </Chip>
          {CHANNEL_TYPES.map((c) => (
            <Chip key={c} href={href({ channel: c })} active={channel === c}>
              {CHANNEL_LABEL[c]}
            </Chip>
          ))}
        </FilterRow>
        <FilterRow label="우선순위">
          <Chip href={href({ priority: undefined })} active={!priority}>
            전체
          </Chip>
          {PRIORITIES.map((p) => (
            <Chip key={p} href={href({ priority: p })} active={priority === p}>
              {p}
            </Chip>
          ))}
          <span className="ml-2 text-xs text-zinc-500">
            세그먼트 {segments.length} · 바이어 {buyerCount}
          </span>
        </FilterRow>
      </div>

      {segments.length === 0 ? (
        <Card>
          <p className="text-sm text-zinc-500">
            조건에 맞는 세그먼트가 없습니다. 세그먼트가 하나도 없다면 <code>npm run db:seed</code>로 기본 세그먼트를 추가하세요.
          </p>
        </Card>
      ) : (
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
              {s.description && <p className="mb-1 text-sm text-zinc-600 dark:text-zinc-400">{s.description}</p>}
              {s.categoryPreference && <p className="mb-3 text-xs text-zinc-500">선호: {s.categoryPreference}</p>}
              {s.buyers.length === 0 ? (
                <p className="text-xs text-zinc-400">바이어 없음</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {s.buyers.map((b) => (
                    <li key={b.id} className="rounded-lg bg-zinc-50 p-3 text-sm dark:bg-zinc-800/50">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-medium">{b.companyName}</span>
                          {b.companyNameJa && <span className="ml-2 text-xs text-zinc-500">{b.companyNameJa}</span>}
                        </div>
                        <span className="shrink-0 text-xs text-zinc-500">제안 {b._count.outreaches}건</span>
                      </div>
                      <dl className="mt-1.5 grid grid-cols-[56px_1fr] gap-x-2 gap-y-0.5 text-xs">
                        <Info label="담당자" value={b.contactName} />
                        <Info label="이메일" value={b.email} />
                        <Info label="웹사이트" value={b.website} />
                        <Info label="지역" value={b.region} />
                        <Info label="출처" value={b.source} />
                        {b.notes && <Info label="메모" value={b.notes} />}
                      </dl>
                      <div className="mt-2 flex gap-2 text-xs">
                        <Link
                          href={`/assessments/new?buyerId=${b.id}`}
                          className="rounded-md border border-violet-300 px-2 py-1 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950"
                        >
                          이 바이어에게 제안 작성
                        </Link>
                        <Link
                          href={`/buyers/${b.id}/edit`}
                          className="rounded-md border border-zinc-300 px-2 py-1 hover:bg-white dark:border-zinc-700 dark:hover:bg-zinc-900"
                        >
                          수정
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <>
      <dt className="text-zinc-500">{label}</dt>
      <dd className={value ? "" : "text-zinc-400"}>{value ?? "미입력"}</dd>
    </>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-14 text-xs text-zinc-500">{label}</span>
      {children}
    </div>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1 text-xs ${
        active
          ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
          : "border border-zinc-300 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
      }`}
    >
      {children}
    </Link>
  );
}
