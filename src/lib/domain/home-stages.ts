import type { DashboardKpi } from "./outreach";
import type { PaymentStatus, QuoteStatus } from "./deal";

/** 홈 단계 카드 입력 — 서버에서 모은 원자료 (모두 오늘 기준) */
export type StageSource = {
  kpi: DashboardKpi;
  products: { assessed: boolean; outreachCount: number }[];
  /** introduced: BazaarLink가 소개(관리자 연결)한 바이어 */
  buyers: { outreachCount: number; introduced: boolean }[];
  quotes: { status: QuoteStatus; validUntil: string | null }[];
  payments: PaymentStatus[];
  reorderDue: number;
  today: string;
};

export type StageMetric = { key: string; label: string; value: number; hint?: string };
export type StageTodo = { label: string; href: string };
export type StageSummary = {
  step: 1 | 2 | 3 | 4;
  label: string;
  href: string;
  metrics: StageMetric[];
  /** 지금 처리할 일 (우선순위순, 없으면 빈 배열) */
  todos: StageTodo[];
  /** 할 일이 없을 때 보여 줄 다음 단계 안내 */
  idle: StageTodo;
};

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 1000) / 10}%` : "—");

export function buildStageSummaries(s: StageSource): StageSummary[] {
  const { kpi } = s;
  const unassessed = s.products.filter((p) => !p.assessed).length;
  const unproposedProducts = s.products.filter((p) => p.assessed && p.outreachCount === 0).length;
  const unproposedBuyers = s.buyers.filter((b) => b.outreachCount === 0).length;
  const openQuotes = s.quotes.filter((q) => q.status === "SENT");
  const expiredQuotes = openQuotes.filter((q) => q.validUntil !== null && q.validUntil < s.today).length;
  const overdue = s.payments.filter((p) => p === "OVERDUE").length;
  const unpaid = s.payments.filter((p) => p !== "PAID").length;
  const positive = kpi.interestedCount + kpi.sampleRequestedCount;

  const todo = (cond: boolean, label: string, href: string) => (cond ? [{ label, href }] : []);

  return [
    {
      step: 1,
      label: "제품",
      href: "/products",
      metrics: [
        { key: "products", label: "등록한 제품", value: s.products.length, hint: unassessed ? `확인 전 ${unassessed}` : undefined },
        { key: "assessments", label: "팔릴지 확인", value: kpi.assessmentCount, hint: kpi.avgScore !== null ? `평균 ${kpi.avgScore}점` : undefined },
        { key: "followUp", label: "다시 제안할 곳", value: kpi.followUpNeededCount },
      ],
      todos: [
        ...todo(s.products.length === 0, "첫 제품 등록하기", "/products/new"),
        ...todo(unassessed > 0, `제품 ${unassessed}개, 팔릴지 확인하기`, "/market"),
        ...todo(kpi.followUpNeededCount > 0, `다시 제안할 곳 ${kpi.followUpNeededCount}곳, 제안서 만들기`, "/proposals"),
        ...todo(unproposedProducts > 0, `아직 제안서를 안 만든 제품 ${unproposedProducts}개`, "/proposals"),
      ],
      idle: { label: "제품 등록", href: "/products/new" },
    },
    {
      step: 2,
      label: "바이어",
      href: "/buyers",
      metrics: [
        { key: "buyers", label: "내 바이어", value: s.buyers.length },
        { key: "introduced", label: "BazaarLink 소개", value: s.buyers.filter((b) => b.introduced).length },
        { key: "unproposed", label: "아직 제안 안 한 바이어", value: unproposedBuyers },
      ],
      todos: [
        ...todo(s.buyers.length === 0, "바이어 소개 안내 보기", "/buyers"),
        ...todo(unproposedBuyers > 0, `아직 제안 안 한 바이어 ${unproposedBuyers}곳 보기`, "/buyers/match"),
      ],
      idle: { label: "어울리는 바이어 찾기", href: "/buyers/match" },
    },
    {
      step: 3,
      label: "주문·대금",
      href: "/orders/quotes",
      metrics: [
        { key: "quotes", label: "답을 기다리는 견적", value: openQuotes.length, hint: expiredQuotes ? `기한 지남 ${expiredQuotes}` : undefined },
        { key: "orders", label: "주문", value: s.payments.length, hint: unpaid ? `입금 전 ${unpaid}` : undefined },
        { key: "reorder", label: "다시 주문할 때", value: s.reorderDue },
      ],
      todos: [
        ...todo(overdue > 0, `입금이 늦은 주문 ${overdue}건 확인`, "/orders?status=OVERDUE"),
        ...todo(expiredQuotes > 0, `기한 지난 견적 ${expiredQuotes}건 확인`, "/orders/quotes?status=SENT"),
        ...todo(s.reorderDue > 0, `다시 주문할 때가 된 곳 ${s.reorderDue}곳 연락`, "/orders/reorder"),
      ],
      idle: { label: "주문·입금 확인", href: "/orders" },
    },
    {
      step: 4,
      label: "결과 보기",
      href: "/insights",
      metrics: [
        { key: "sent", label: "보낸 제안", value: kpi.sentCount },
        { key: "replied", label: "답장", value: kpi.repliedCount, hint: `답장 비율 ${pct(kpi.repliedCount, kpi.sentCount)}` },
        { key: "positive", label: "관심·샘플 요청", value: positive, hint: kpi.declinedCount ? `거절 ${kpi.declinedCount}` : undefined },
      ],
      todos: todo(kpi.actionDueCount > 0, `오늘까지 할 일 ${kpi.actionDueCount}건`, "/#summary"),
      idle: { label: "전체 진행 결과", href: "/insights" },
    },
  ];
}

/** 홈 맨 위 "지금 할 일" — 할 일이 있는 첫 단계의 첫 할 일 (없으면 null) */
export function nextAction(stages: StageSummary[]): StageTodo | null {
  return stages.find((s) => s.todos.length > 0)?.todos[0] ?? null;
}