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
        { key: "products", label: "등록 제품", value: s.products.length, hint: unassessed ? `미검증 ${unassessed}` : undefined },
        { key: "assessments", label: "수요 평가", value: kpi.assessmentCount, hint: kpi.avgScore !== null ? `평균 ${kpi.avgScore}점` : undefined },
        { key: "followUp", label: "신규 제안 필요", value: kpi.followUpNeededCount },
      ],
      todos: [
        ...todo(s.products.length === 0, "첫 제품 등록하기", "/products/new"),
        ...todo(unassessed > 0, `미검증 제품 ${unassessed}개 시장성 검증`, "/market"),
        ...todo(kpi.followUpNeededCount > 0, `신규 제안 ${kpi.followUpNeededCount}건 작성`, "/proposals"),
        ...todo(unproposedProducts > 0, `아직 제안 안 한 제품 ${unproposedProducts}개`, "/proposals"),
      ],
      idle: { label: "제품등록", href: "/products/new" },
    },
    {
      step: 2,
      label: "바이어",
      href: "/buyers",
      metrics: [
        { key: "buyers", label: "내 바이어", value: s.buyers.length },
        { key: "introduced", label: "BazaarLink 소개", value: s.buyers.filter((b) => b.introduced).length },
        { key: "unproposed", label: "미제안 바이어", value: unproposedBuyers },
      ],
      todos: [
        ...todo(s.buyers.length === 0, "바이어 소개 안내 보기", "/buyers"),
        ...todo(unproposedBuyers > 0, `미제안 바이어 ${unproposedBuyers}곳 매칭`, "/buyers/match"),
      ],
      idle: { label: "바이어 매칭", href: "/buyers/match" },
    },
    {
      step: 3,
      label: "수주·회수",
      href: "/orders/quotes",
      metrics: [
        { key: "quotes", label: "응답 대기 견적", value: openQuotes.length, hint: expiredQuotes ? `기한 지남 ${expiredQuotes}` : undefined },
        { key: "orders", label: "발주", value: s.payments.length, hint: unpaid ? `미회수 ${unpaid}` : undefined },
        { key: "reorder", label: "재발주 예정", value: s.reorderDue },
      ],
      todos: [
        ...todo(overdue > 0, `연체 ${overdue}건 회수`, "/orders?status=OVERDUE"),
        ...todo(expiredQuotes > 0, `기한 지난 견적 ${expiredQuotes}건 확인`, "/orders/quotes?status=SENT"),
        ...todo(s.reorderDue > 0, `재발주 예정 ${s.reorderDue}곳 연락`, "/orders/reorder"),
      ],
      idle: { label: "발주·회수", href: "/orders" },
    },
    {
      step: 4,
      label: "성과 검증",
      href: "/insights",
      metrics: [
        { key: "sent", label: "제안 발송", value: kpi.sentCount },
        { key: "replied", label: "회신", value: kpi.repliedCount, hint: `회신율 ${pct(kpi.repliedCount, kpi.sentCount)}` },
        { key: "positive", label: "관심·샘플", value: positive, hint: kpi.declinedCount ? `거절 ${kpi.declinedCount}` : undefined },
      ],
      todos: todo(kpi.actionDueCount > 0, `오늘까지 후속 액션 ${kpi.actionDueCount}건`, "/#summary"),
      idle: { label: "전체 퍼널", href: "/insights" },
    },
  ];
}

/** 홈 맨 위 "지금 할 일" — 할 일이 있는 첫 단계의 첫 할 일 (없으면 null) */
export function nextAction(stages: StageSummary[]): StageTodo | null {
  return stages.find((s) => s.todos.length > 0)?.todos[0] ?? null;
}
