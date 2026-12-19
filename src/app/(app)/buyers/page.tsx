import { Suspense } from "react";
import { StageSteps } from "@/components/stage-steps";
import Link from "next/link";
import { connection } from "next/server";
import { Card, DbNotice, LoadingText, pillPrimary, pillSecondary } from "@/components/ui";
import { PoolNoticeCard } from "@/components/pool-notice";
import { listBuyerSegments, poolSource } from "@/lib/assessments";
import { filterBySource, parseBuyerSource, poolNotice } from "@/lib/domain/buyer-flow";
import { getSessionContext } from "@/lib/auth";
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
      <StageSteps stage="buyer" current="list" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight">내 바이어</h1>
          <p className="text-sm text-zinc-500">BazaarLink가 소개한 일본 바이어와 직접 등록한 거래처를 함께 관리합니다. 바이어별로 제안을 작성할 수 있습니다.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/buyers/match" className={pillPrimary}>
            바이어 매칭 →
          </Link>
          <Link href="/buyers/new" className={pillSecondary}>
            기존 거래처 직접 등록
          </Link>
        </div>
      </div>
      <Suspense fallback={<LoadingText />}>
        <BuyerList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function BuyerList({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();

  const sp = await searchParams;
  const channel = CHANNEL_TYPES.find((c) => c === sp.channel) as ChannelType | undefined;
  const priority = PRIORITIES.find((p) => p === sp.priority) as Priority | undefined;
  const source = parseBuyerSource(sp.source);
  const [segments, pool] = await Promise.all([listBuyerSegments(orgId, { channel, priority }), poolSource(orgId)]);
  // 세그먼트 순서(우선순위 → 채널 → 이름) 그대로 펼쳐서 한 목록으로
  const all = segments.flatMap((s) => s.buyers.map((b) => ({ ...b, segment: s, introduced: b._count.leadLinks > 0 })));
  const buyers = filterBySource(all, source);
  const notice = poolNotice(pool);
  const directLink = (
    <Link href="/buyers/new" className="underline-offset-2 hover:underline">
      기존 거래처가 있다면 직접 등록
    </Link>
  );

  // 아직 아무 바이어도 없으면(필터 없이) 소개 대기 안내만 크게 보여 준다
  if (!channel && !priority && !source && all.length === 0) {
    return <PoolNoticeCard large notice={notice} footer={<>연결되면 이 목록에 &lsquo;BazaarLink 소개&rsquo;로 표시됩니다. · {directLink}</>} />;
  }

  const href = (next: { channel?: string; priority?: string; source?: string }) => {
    const q = new URLSearchParams();
    const c = "channel" in next ? next.channel : channel;
    const p = "priority" in next ? next.priority : priority;
    const o = "source" in next ? next.source : source;
    if (o) q.set("source", o);
    if (c) q.set("channel", c);
    if (p) q.set("priority", p);
    const s = q.toString();
    return s ? `/buyers?${s}` : "/buyers";
  };

  return (
    <>
      <PoolNoticeCard notice={notice} />
      <div className="flex flex-col gap-2 text-sm">
        <FilterRow label="경로">
          <Chip href={href({ source: undefined })} active={!source}>
            전체
          </Chip>
          <Chip href={href({ source: "intro" })} active={source === "intro"}>
            BazaarLink 소개
          </Chip>
          <Chip href={href({ source: "direct" })} active={source === "direct"}>
            직접 등록
          </Chip>
        </FilterRow>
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
            바이어 {buyers.length}명
          </span>
        </FilterRow>
      </div>

      {buyers.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center gap-3 py-6 text-sm text-zinc-500">
            <p>조건에 맞는 바이어가 없습니다.</p>
            <Link href="/buyers" className={pillSecondary}>
              필터 해제
            </Link>
          </div>
        </Card>
      ) : (
        <div className="relative overflow-x-auto rounded-2xl border border-zinc-200 bg-panel dark:border-zinc-800">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-zinc-200 text-xs font-semibold text-zinc-600 dark:text-zinc-300 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3">회사명</th>
                <th className="px-4 py-3">유형</th>
                <th className="px-4 py-3">담당자</th>
                <th className="px-4 py-3">이메일</th>
                <th className="px-4 py-3">지역</th>
                <th className="px-4 py-3">출처</th>
                <th className="px-4 py-3 text-right">제안</th>
                <th className="px-4 py-3 text-right">
                  <span className="sr-only">작업</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {buyers.map((b) => (
                <tr key={b.id} className="border-t border-zinc-100 align-top first:border-t-0 dark:border-zinc-800">
                  <td className="px-4 py-3">
                    <span className="font-semibold">{b.companyName}</span>
                    {b.introduced && (
                      <span className="ml-1.5 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-800 dark:bg-violet-900 dark:text-violet-200">
                        BazaarLink 소개
                      </span>
                    )}
                    {b.companyNameJa && <span className="block text-xs text-zinc-500">{b.companyNameJa}</span>}
                    {b.website && /^https?:\/\//i.test(b.website) && (
                      <a href={b.website} target="_blank" rel="noreferrer" className="block max-w-56 truncate text-xs text-sky-700 hover:underline dark:text-sky-400">
                        {b.website}
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5">
                      <span className={`rounded px-1.5 text-xs font-bold ${PRIORITY_CLS[b.segment.priority]}`}>{b.segment.priority}</span>
                      {b.segment.name}
                    </span>
                    <span className="text-xs text-zinc-500">{CHANNEL_LABEL[b.segment.channelType]}</span>
                  </td>
                  <Cell value={b.contactName} />
                  <Cell value={b.email} />
                  <Cell value={b.region} />
                  <Cell value={b.source} />
                  <td className="px-4 py-3 text-right tabular-nums">{b._count.outreaches}건</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5 text-xs whitespace-nowrap">
                      <Link
                        href={`/proposals/new?buyerId=${b.id}`}
                        className="rounded-md border border-violet-300 px-2 py-1 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950"
                      >
                        제안 작성
                      </Link>
                      <Link
                        href={`/buyers/${b.id}/edit`}
                        className="rounded-md border border-zinc-300 px-2 py-1 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                      >
                        수정
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-zinc-500">
        <Link href="/buyers/segments" className="underline-offset-2 hover:underline">
          세그먼트 관리(고급)
        </Link>{" "}
        — 바이어가 늘면 유형별 우선순위·선호를 조정해 추천 순서를 다듬을 수 있습니다.
      </p>
    </>
  );
}

function Cell({ value }: { value: string | null }) {
  return <td className={`px-4 py-3 ${value ? "" : "text-zinc-400"}`}>{value ?? "—"}</td>;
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
