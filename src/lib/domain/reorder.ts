/**
 * 7단계 — 재발주(리피트) 주기.
 * 별도 테이블 없이 바이어×제품별 발주 이력에서 계산한다(입력한 발주일·출고일·수량만 사용).
 * 발주가 2건 미만이면 주기를 추정하지 않는다.
 */

export type ReorderOrder = { orderedAt: string; shippedAt: string | null; quantity: number };

export type ReorderStatus = "NEED_DATA" | "OK" | "UPCOMING" | "DUE";
export const REORDER_LABEL: Record<ReorderStatus, string> = {
  NEED_DATA: "이력 부족",
  OK: "주기 내",
  UPCOMING: "재발주 임박",
  DUE: "예상일 경과",
};

export type ReorderCycle = {
  orderCount: number;
  lastOrderedAt: string;
  /** 직전 출고일 (출고 기록이 없으면 null) */
  lastShippedAt: string | null;
  /** 실제 재발주 간격(일) — 연속 발주일 사이 */
  intervals: number[];
  avgIntervalDays: number | null;
  avgQuantity: number;
  lastQuantity: number;
  /** 예상 다음 발주일 = 마지막 발주일 + 평균 간격 */
  expectedNextAt: string | null;
  daysUntilNext: number | null;
  status: ReorderStatus;
};

/** 예상일까지 이 일수 이내면 '임박' */
export const UPCOMING_DAYS = 14;

const DAY = 86_400_000;
const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function computeReorderCycle(orders: ReorderOrder[], today: string): ReorderCycle | null {
  if (orders.length === 0) return null;
  const sorted = [...orders].sort((a, b) => a.orderedAt.localeCompare(b.orderedAt));
  const intervals = sorted.slice(1).map((o, i) => Math.round((toMs(o.orderedAt) - toMs(sorted[i].orderedAt)) / DAY));
  const avgIntervalDays = intervals.length ? Math.round(intervals.reduce((s, n) => s + n, 0) / intervals.length) : null;
  const last = sorted[sorted.length - 1];
  const shipped = sorted.map((o) => o.shippedAt).filter((d): d is string => !!d);
  const expectedNextAt = avgIntervalDays !== null ? toDay(toMs(last.orderedAt) + avgIntervalDays * DAY) : null;
  const daysUntilNext = expectedNextAt ? Math.round((toMs(expectedNextAt) - toMs(today)) / DAY) : null;

  let status: ReorderStatus = "NEED_DATA";
  if (daysUntilNext !== null) status = daysUntilNext < 0 ? "DUE" : daysUntilNext <= UPCOMING_DAYS ? "UPCOMING" : "OK";

  return {
    orderCount: sorted.length,
    lastOrderedAt: last.orderedAt,
    lastShippedAt: shipped.length ? shipped.sort().at(-1)! : null,
    intervals,
    avgIntervalDays,
    avgQuantity: Math.round(sorted.reduce((s, o) => s + o.quantity, 0) / sorted.length),
    lastQuantity: last.quantity,
    expectedNextAt,
    daysUntilNext,
    status,
  };
}

/** 바이어×제품별로 묶어 주기 계산 — 리마인드가 급한 순 (경과 → 임박 → 주기 내 → 이력 부족) */
export function groupReorderCycles<T extends ReorderOrder & { buyerId: string; productId: string }>(
  orders: T[],
  today: string,
): { key: string; first: T; cycle: ReorderCycle }[] {
  const groups = new Map<string, T[]>();
  for (const o of orders) {
    const key = `${o.buyerId}:${o.productId}`;
    groups.set(key, [...(groups.get(key) ?? []), o]);
  }
  const rank: Record<ReorderStatus, number> = { DUE: 0, UPCOMING: 1, OK: 2, NEED_DATA: 3 };
  return [...groups.entries()]
    .map(([key, list]) => ({ key, first: list[0], cycle: computeReorderCycle(list, today)! }))
    .sort(
      (a, b) =>
        rank[a.cycle.status] - rank[b.cycle.status] ||
        (a.cycle.daysUntilNext ?? Infinity) - (b.cycle.daysUntilNext ?? Infinity) ||
        b.cycle.lastOrderedAt.localeCompare(a.cycle.lastOrderedAt),
    );
}
