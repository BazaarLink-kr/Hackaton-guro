import Link from "next/link";
import { connection } from "next/server";
import { Card, DbNotice } from "@/components/ui";
import { getSessionContext } from "@/lib/auth";
import { insightSource } from "@/lib/deals";
import { MIN_SAMPLE, aggregateFunnel, evidenceLabel, rate, scoreBand, type Funnel, type InsightRow } from "@/lib/domain/insights";
import { CHANNEL_LABEL, type ChannelType } from "@/lib/domain/outreach";
import { isDatabaseConfigured } from "@/lib/prisma";

/** 4단계 성과 검증 공용: 데이터 로드·빈 상태·전환율 표 */

export type Dimension = { title: string; subtitle: string; group: (r: InsightRow) => string; label?: (key: string) => string };

export const SEGMENT_DIMENSIONS: Dimension[] = [
  {
    title: "세그먼트(채널)별 반응",
    subtitle: "BuyerSegment 채널 유형 기준",
    group: (r) => r.channelType,
    label: (k) => CHANNEL_LABEL[k as ChannelType] ?? k,
  },
  { title: "우선순위별 반응", subtitle: "세그먼트 우선순위 A/B/C", group: (r) => r.priority, label: (k) => `우선순위 ${k}` },
];

export const EVIDENCE_DIMENSIONS: Dimension[] = [
  {
    title: "수요 근거 조합별 설득력",
    subtitle: "제안서에 들어간 근거 (평가 스냅샷 기준)",
    group: (r) => evidenceLabel(r.evidence),
  },
  {
    title: "뉴스 한 줄 포함 여부",
    subtitle: "수요 발생 뉴스 한 줄의 효과",
    group: (r) => (r.evidence.news ? "뉴스 포함" : "뉴스 없음"),
  },
  {
    title: "제안 시점 수요 점수대별",
    subtitle: "초기 점수가 실제 발주·재발주와 이어지는지",
    group: (r) => scoreBand(r.score),
  },
];

/** 표의 비율 열: 분자/분모, 막대는 0~100% 한 색 (크기만 표현) */
export const RATE_COLS: { key: keyof Funnel; label: string }[] = [
  { key: "replied", label: "답장 비율" },
  { key: "positive", label: "관심·샘플" },
  { key: "quoted", label: "견적" },
  { key: "ordered", label: "발주" },
  { key: "reordered", label: "재발주" },
];

/** 발송 기록된 제안 행. DB 미연결이면 null, 발송 0건이면 [] */
export async function loadInsightRows(): Promise<InsightRow[] | null> {
  await connection();
  if (!isDatabaseConfigured) return null;
  const { orgId } = await getSessionContext();
  return (await insightSource(orgId)).filter((r) => r.sendStatus === "SENT");
}

export function InsightEmpty({ rows }: { rows: InsightRow[] | null }) {
  if (rows === null) return <DbNotice />;
  return (
    <Card>
      <p className="py-6 text-center text-sm text-zinc-500">
        아직 발송 기록된 제안이 없어 검증할 데이터가 없습니다. 제안을 발송하고{" "}
        <Link href="/" className="underline">
          홈 보낸 제안 현황
        </Link>
        에서 회신·반응을 기록하면 여기에 쌓입니다.
      </p>
    </Card>
  );
}

export function SampleNote({ sent }: { sent: number }) {
  return (
    <p className="text-sm text-zinc-500">
      발송 제안 {sent}건 기준. 그룹 표본이 {MIN_SAMPLE}건 미만이면 비율 차이를 결론으로 쓰기 어렵습니다(표본 부족 표시).
    </p>
  );
}

export function DimensionCards({ rows, dimensions }: { rows: InsightRow[]; dimensions: Dimension[] }) {
  return (
    <div className="grid gap-6">
      {dimensions.map((d) => (
        <Card key={d.title} title={d.title} subtitle={d.subtitle}>
          <FunnelTable funnels={aggregateFunnel(rows, d.group)} label={d.label} />
        </Card>
      ))}
    </div>
  );
}

function FunnelTable({ funnels, label = (k) => k }: { funnels: Funnel[]; label?: (key: string) => string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead className="whitespace-nowrap text-left text-xs font-semibold text-zinc-600 dark:text-zinc-300">
          <tr>
            <th className="py-2">그룹</th>
            <th className="py-2 text-right">발송</th>
            {RATE_COLS.map((c) => (
              <th key={c.key} className="py-2 pl-3">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {funnels.map((f) => {
            const small = f.sent < MIN_SAMPLE;
            return (
              <tr key={f.key} className="border-t border-zinc-100 dark:border-zinc-800">
                <td className="whitespace-nowrap py-2 pr-2">
                  {label(f.key)}
                  {small && <span className="ml-1 rounded bg-zinc-100 px-1 text-[10px] text-zinc-500 dark:bg-zinc-800">표본 부족</span>}
                </td>
                <td className="py-2 text-right">{f.sent}</td>
                {RATE_COLS.map((c) => (
                  <RateCell key={c.key} n={f[c.key] as number} d={f.sent} label={c.label} muted={small} />
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RateCell({ n, d, label, muted }: { n: number; d: number; label: string; muted: boolean }) {
  const r = rate(n, d) ?? 0;
  return (
    <td className="py-2 pl-3" title={`${label}: ${n} / ${d}건 (${r}%)`}>
      <div className="flex items-center gap-1.5">
        <div className="h-1.5 w-14 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div
            className={`h-full rounded-full ${muted ? "bg-violet-300 dark:bg-violet-800" : "bg-violet-600 dark:bg-violet-400"}`}
            style={{ width: `${r}%` }}
          />
        </div>
        <span className="text-xs">
          {r}% <span className="text-zinc-400">({n})</span>
        </span>
      </div>
    </td>
  );
}
