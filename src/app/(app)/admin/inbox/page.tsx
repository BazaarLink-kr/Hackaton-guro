import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ConnectControl, NoteField, StatusSelect } from "@/components/admin-inbox";
import { CopyButton } from "@/components/copy-button";
import { DbNotice, LoadingText, PageTitle, fmtDate } from "@/components/ui";
import { getSessionContext } from "@/lib/auth";
import { SELLER_KIND_LABEL } from "@/lib/domain/access";
import { INVITE_STATUSES, INVITE_STATUS_LABEL, LEAD_STATUSES, LEAD_STATUS_LABEL, suitableSellers, type SuitableSeller } from "@/lib/domain/leads";
import { CHANNEL_LABEL } from "@/lib/domain/outreach";
import { CATEGORY_OPTIONS } from "@/lib/domain/types";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export const metadata = { title: "접수함" };

type Props = PageProps<"/admin/inbox">;

export default function AdminInboxPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<LoadingText />}>
      <Inbox searchParams={searchParams} />
    </Suspense>
  );
}

const tabCls = (on: boolean) =>
  `rounded-md px-3 py-1.5 text-sm ${on ? "bg-white font-medium shadow-sm dark:bg-zinc-800" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"}`;
const chipCls = (on: boolean) =>
  `rounded-full border px-3 py-1 text-xs ${on ? "border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950" : "border-zinc-300 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"}`;

async function Inbox({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const ctx = await getSessionContext();
  if (!ctx.isAdmin) notFound();

  const sp = await searchParams;
  const tab = sp.tab === "leads" ? "leads" : "invites";
  const statuses: readonly string[] = tab === "leads" ? LEAD_STATUSES : INVITE_STATUSES;
  const status = statuses.find((s) => s === sp.status);

  const [inviteCount, leadCount] = await Promise.all([prisma.inviteRequest.count(), prisma.buyerLead.count()]);
  const href = (q: { tab?: string; status?: string }) => {
    const p = new URLSearchParams();
    if (q.tab === "leads") p.set("tab", "leads");
    if (q.status) p.set("status", q.status);
    const s = p.toString();
    return `/admin/inbox${s ? `?${s}` : ""}`;
  };
  const labels: Record<string, string> = tab === "leads" ? LEAD_STATUS_LABEL : INVITE_STATUS_LABEL;

  return (
    <>
      <PageTitle title="접수함" desc="랜딩 페이지로 들어온 초대 코드 요청과 바이어 접수를 확인하고, 바이어는 맞는 판매자 회사에 연결합니다." />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-900" aria-label="접수 종류">
          <Link href={href({})} className={tabCls(tab === "invites")} aria-current={tab === "invites" ? "page" : undefined}>
            초대 코드 요청 {inviteCount}
          </Link>
          <Link href={href({ tab: "leads" })} className={tabCls(tab === "leads")} aria-current={tab === "leads" ? "page" : undefined}>
            바이어 접수 {leadCount}
          </Link>
        </nav>
        <div className="flex flex-wrap gap-1.5" aria-label="상태 필터">
          <Link href={href({ tab })} className={chipCls(!status)}>
            전체
          </Link>
          {statuses.map((s) => (
            <Link key={s} href={href({ tab, status: s })} className={chipCls(status === s)}>
              {labels[s]}
            </Link>
          ))}
        </div>
      </div>
      {tab === "leads" ? <LeadList status={status} /> : <InviteList status={status} />}
    </>
  );
}

function Empty() {
  return <p className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">접수 건이 없습니다.</p>;
}

function Contact({ name, email, phone }: { name: string; email: string; phone: string | null }) {
  return (
    <div className="flex flex-col gap-0.5 text-sm">
      <span>{name}</span>
      <span className="flex items-center gap-1.5 break-all text-zinc-600 dark:text-zinc-400">
        {email} <CopyButton text={email} />
      </span>
      {phone && <span className="text-xs text-zinc-500">{phone}</span>}
    </div>
  );
}

/** 바이어 관심 카테고리와 맞는 판매자 (검증된 제품 수 표시) — 운영자가 연결 대상을 빨리 고르도록 */
function SuitableSellers({ list }: { list: SuitableSeller[] }) {
  return (
    <span className="text-xs text-zinc-600 dark:text-zinc-400">
      적합 판매자: {list.length ? list.map((s) => `${s.name}(${s.verifiedCount ? `검증 ${s.verifiedCount}` : "등록만"})`).join(" · ") : "카테고리가 맞는 판매자 없음"}
    </span>
  );
}

const rowCls ="grid gap-4 rounded-xl border border-zinc-200 bg-white p-4 md:grid-cols-[1.2fr_1.4fr_1fr] dark:border-zinc-800 dark:bg-zinc-900";

async function InviteList({ status }: { status?: string }) {
  const rows = await prisma.inviteRequest.findMany({
    where: status ? { status: status as (typeof INVITE_STATUSES)[number] } : {},
    orderBy: { createdAt: "desc" },
  });
  if (rows.length === 0) return <Empty />;
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.id} className={rowCls}>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-zinc-500">{fmtDate(r.createdAt)}</span>
            <span className="font-medium">
              {r.companyName} <span className="text-xs font-normal text-zinc-500">{SELLER_KIND_LABEL[r.sellerKind]}</span>
            </span>
            <Contact name={r.contactName} email={r.email} phone={r.phone} />
          </div>
          <p className="whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">{r.message || <span className="text-zinc-400">문의 내용 없음</span>}</p>
          <div className="flex flex-col gap-2">
            <StatusSelect key={r.status} kind="invite" id={r.id} value={r.status} />
            <NoteField kind="invite" id={r.id} value={r.adminNote} />
          </div>
        </li>
      ))}
    </ul>
  );
}

async function LeadList({ status }: { status?: string }) {
  const [rows, sellers] = await Promise.all([
    prisma.buyerLead.findMany({
      where: status ? { status: status as (typeof LEAD_STATUSES)[number] } : {},
      orderBy: { createdAt: "desc" },
      include: { links: { select: { organizationId: true, organization: { select: { name: true } } }, orderBy: { createdAt: "asc" } } },
    }),
    prisma.organization.findMany({
      where: { type: "SELLER", isDemo: false },
      orderBy: { name: "asc" },
      select: { id: true, name: true, products: { select: { category: true, _count: { select: { assessments: true } } } } },
    }),
  ]);
  if (rows.length === 0) return <Empty />;
  // 적합 판매자 판정용: 제품 카테고리 + 시장성 검증 여부
  const sellerProducts = sellers.map((s) => ({
    id: s.id,
    name: s.name,
    products: s.products.map((p) => ({ category: p.category, verified: p._count.assessments > 0 })),
  }));
  const sellerOptions = sellers.map(({ id, name }) => ({ id, name }));
  const suitableFor = (r: (typeof rows)[number]) =>
    suitableSellers({ categories: r.categories, linkedOrgIds: r.links.map((l) => l.organizationId) }, sellerProducts);
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.id} className={rowCls}>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-zinc-500">{fmtDate(r.createdAt)}</span>
            <span className="font-medium">
              {r.companyName} <span className="text-xs font-normal text-zinc-500">{CHANNEL_LABEL[r.channelType]}</span>
            </span>
            <Contact name={r.contactName} email={r.email} phone={r.phone} />
          </div>
          <div className="flex flex-col gap-2 text-sm">
            <p>
              <span className="text-zinc-500">관심 </span>
              {r.categories.map((c) => CATEGORY_OPTIONS.find((o) => o.value === c)?.ko ?? c).join(", ")}
            </p>
            {r.conditionNote && <p className="whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">{r.conditionNote}</p>}
            <p className="text-xs text-zinc-500">동의 {fmtDate(r.consentShareAt)} · 문구 {r.consentVersion}</p>
            <div className="flex flex-col gap-1">
              <span className="text-xs text-zinc-500">
                연결된 판매자: {r.links.length ? r.links.map((l) => l.organization.name).join(", ") : "없음"}
              </span>
              <SuitableSellers list={suitableFor(r)} />
              <ConnectControl leadId={r.id} sellers={sellerOptions} suitable={suitableFor(r)} />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <StatusSelect key={r.status} kind="lead" id={r.id} value={r.status} />
            <NoteField kind="lead" id={r.id} value={r.adminNote} />
          </div>
        </li>
      ))}
    </ul>
  );
}
