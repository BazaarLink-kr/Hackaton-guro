import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionContext } from "@/lib/auth";
import { connection } from "next/server";
import { DraftEditor, type DraftView } from "@/components/draft-editor";
import { ScoreCard } from "@/components/score-card";
import { ComplianceChecklist } from "@/components/compliance-checklist";
import { Card, DbNotice, InfoTip, LoadingText, fmtDate } from "@/components/ui";
import { GRADE_HINT } from "@/lib/domain/hints";
import { OutreachRecorder } from "@/components/outreach-recorder";
import { OutreachSummaryTable } from "@/components/outreach-summary-table";
import {
  draftsByLanguage,
  getAssessment,
  kstDate,
  listBuyers,
  listOutreaches,
  proposedBuyerIds,
  scoreOf,
  toInput,
  toOutreachRow,
} from "@/lib/assessments";
import { aggregateKeywords, selectAppealKeywords } from "@/lib/domain/keywords";
import { matchBuyersForProduct } from "@/lib/domain/segment-match";
import { scoreGrade } from "@/lib/domain/scoring";
import { KEYWORD_TYPES, KEYWORD_TYPE_LABEL, categoryKo, toCategory } from "@/lib/domain/types";
import { isDatabaseConfigured } from "@/lib/prisma";

export default function AssessmentPage({ params }: PageProps<"/assessments/[id]">) {
  return (
    <Suspense fallback={<LoadingText />}>
      <AssessmentDetail params={params} />
    </Suspense>
  );
}

const nf = new Intl.NumberFormat("ko-KR");

async function AssessmentDetail({ params }: Pick<PageProps<"/assessments/[id]">, "params">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();

  const { id } = await params;
  const a = await getAssessment(orgId, id);
  if (!a) notFound();

  const score = scoreOf(a);
  const input = toInput(a);
  const kw = aggregateKeywords(input.keywords);
  const appeal = selectAppealKeywords(input.keywords);
  const appealSet = new Set(appeal.rows.map((r) => r.keyword));
  const drafts = draftsByLanguage(a);
  const [buyers, outreaches, proposed] = await Promise.all([
    listBuyers(orgId),
    listOutreaches(orgId, { assessmentId: a.id }),
    proposedBuyerIds(orgId, a.productId),
  ]);
  const recommended = matchBuyersForProduct(
    {
      category: toCategory(a.product.category),
      hasKoreaRecord: a.oliveYoungRank !== null || a.reviewCount !== null || a.monthlySales !== null,
      hasTrendSignal: !!(a.trendNote || a.newsLine),
    },
    buyers,
    proposed,
  ).slice(0, 5);
  const toView = (list: typeof a.drafts): DraftView[] =>
    list.map((d) => ({
      id: d.id,
      version: d.version,
      subject: d.subject,
      body: d.body,
      status: d.status,
      createdAt: fmtDate(d.createdAt),
    }));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-zinc-500">
            {categoryKo(a.product.category)} · 평가 v{a.version} · 평가일 {fmtDate(a.createdAt)}
          </p>
          <h1 className="text-[28px] font-bold tracking-tight">
            {a.product.name}
            {a.product.nameJa && <span className="ml-2 text-base font-normal text-zinc-500">{a.product.nameJa}</span>}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/market/${a.productId}`}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            수치 수정 후 재검증
          </Link>
        </div>
      </div>

      {/* 결과 요약 한 줄 + 지금 할 일 버튼 하나 */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-200 bg-violet-50 px-5 py-4 dark:border-violet-800 dark:bg-violet-950/40">
        <p className="text-base">
          수요 스코어 <b className="text-2xl tabular-nums">{score.total}점</b>
          <span className="ml-2 inline-flex items-center gap-1 font-semibold">
            {scoreGrade(score.total).label} <InfoTip text={GRADE_HINT[scoreGrade(score.total).tone]} />
          </span>
          <span className="mt-0.5 block text-sm text-zinc-600 dark:text-zinc-400">
            {score.missing.length > 0
              ? `보완 필요 ${score.missing.length}개 · 지금 점수로도 제안서를 만들 수 있습니다.`
              : "보완 필요 항목 없음"}
          </span>
        </p>
        <Link
          href={`/proposals/new?productId=${a.productId}`}
          className="rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
        >
          이 제품으로 제안 작성 →
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Card title="수요 스코어">
            <ScoreCard score={score} />
          </Card>

          <Card title="성분·표기·규제 점검" subtitle="제품 단위 · 모든 평가 차수 공통">
            <ComplianceChecklist
              productId={a.productId}
              checks={a.product.complianceChecks.map((c) => ({
                item: c.item,
                status: c.status,
                note: c.note,
                checkedAt: c.checkedAt ? fmtDate(c.checkedAt) : null,
              }))}
            />
          </Card>

          <Card title="일본 검색 수요 합산">
            {kw.count === 0 ? (
              <p className="text-sm text-zinc-500">입력된 키워드가 없습니다.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  <tr>
                    <th className="py-1">유형</th>
                    <th className="py-1 text-right">키워드</th>
                    <th className="py-1 text-right">조회수</th>
                    <th className="py-1 text-right">전년비</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {KEYWORD_TYPES.map((t) => (
                    <tr key={t} className="border-t border-zinc-100 dark:border-zinc-800">
                      <td className="py-1.5">{KEYWORD_TYPE_LABEL[t].ko}</td>
                      <td className="text-right">{kw.byType[t].count}</td>
                      <td className="text-right">
                        {kw.byType[t].withVolume ? nf.format(kw.byType[t].totalVolume) : "-"}
                      </td>
                      <td className="text-right">{kw.byType[t].avgYoy !== null ? `${kw.byType[t].avgYoy}%` : "-"}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-zinc-300 font-semibold dark:border-zinc-700">
                    <td className="py-1.5">합계</td>
                    <td className="text-right">{kw.count}</td>
                    <td className="text-right">{nf.format(kw.totalVolume)}</td>
                    <td className="text-right">{kw.avgYoy !== null ? `${kw.avgYoy}%` : "-"}</td>
                  </tr>
                </tbody>
              </table>
            )}
            {a.keywords.length > 0 && (
              <ul className="mt-3 flex flex-col gap-1 text-xs text-zinc-500">
                {a.keywords.map((k) => (
                  <li key={k.id}>
                    {appealSet.has(k.keyword) && (
                      <span className="mr-1 rounded bg-violet-100 px-1 font-medium text-violet-700 dark:bg-violet-900 dark:text-violet-200">
                        {appeal.mode === "manual" ? "어필" : "추천"}
                      </span>
                    )}
                    [{KEYWORD_TYPE_LABEL[k.type].ko}] {k.keyword} —{" "}
                    {k.monthlyVolume !== null ? `${nf.format(k.monthlyVolume)}회` : "조회수 미입력"}
                    {k.source && ` · ${k.source}`}
                    {k.yahooCheckedAt && (
                      <span className="text-zinc-400">
                        {" "}
                        · Yahoo! JAPAN 웹 {k.yahooWebHits !== null ? `約${nf.format(k.yahooWebHits)}件` : "-"} / 쇼핑{" "}
                        {k.yahooShoppingHits !== null ? `${nf.format(k.yahooShoppingHits)}件` : "-"} (
                        {k.yahooCheckedAt.toISOString().slice(0, 10)} 조회, 참고)
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card title="제안서 초안">
            <DraftEditor assessmentId={a.id} drafts={{ KO: toView(drafts.KO), JA: toView(drafts.JA) }} />
          </Card>

          <Card
            title={`제안 기록 (${outreaches.length})`}
            actions={<span className="text-xs text-zinc-500">Gmail·메일 앱에서 발송 후 기록</span>}
          >
            <div className="flex flex-col gap-5">
              <OutreachRecorder
                assessmentId={a.id}
                buyers={buyers.map((b) => ({
                  id: b.id,
                  companyName: b.companyName,
                  segmentName: b.segment.name,
                  priority: b.segment.priority,
                  email: b.email,
                }))}
                jaDraft={
                  drafts.JA[0]
                    ? {
                        version: drafts.JA[0].version,
                        subject: drafts.JA[0].subject,
                        body: drafts.JA[0].body,
                      }
                    : null
                }
                recommended={recommended}
              />
              {outreaches.length > 0 && (
                <OutreachSummaryTable
                  rows={outreaches.map(toOutreachRow)}
                  showFilters={false}
                  showProduct={false}
                  today={kstDate(new Date())}
                />
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
