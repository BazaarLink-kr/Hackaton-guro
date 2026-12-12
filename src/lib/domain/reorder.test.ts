import { describe, expect, it } from "vitest";
import { computeReorderCycle, groupReorderCycles } from "./reorder";

const o = (orderedAt: string, quantity: number, shippedAt: string | null = null) => ({ orderedAt, quantity, shippedAt });

describe("computeReorderCycle", () => {
  it("발주 1건이면 주기를 추정하지 않는다", () => {
    const c = computeReorderCycle([o("2026-10-01", 300, "2026-10-10")], "2026-12-12")!;
    expect(c).toMatchObject({ orderCount: 1, avgIntervalDays: null, expectedNextAt: null, status: "NEED_DATA", lastShippedAt: "2026-10-10" });
  });

  it("평균 간격으로 예상일 계산 (입력 순서와 무관)", () => {
    const c = computeReorderCycle([o("2026-10-01", 500, "2026-10-12"), o("2026-08-01", 300, "2026-08-10")], "2026-11-01")!;
    expect(c).toMatchObject({
      intervals: [61],
      avgIntervalDays: 61,
      expectedNextAt: "2026-12-01",
      daysUntilNext: 30,
      status: "OK",
      avgQuantity: 400,
      lastQuantity: 500,
      lastShippedAt: "2026-10-12",
    });
  });

  it("임박(14일 이내)·경과", () => {
    const orders = [o("2026-08-01", 300), o("2026-10-01", 500)];
    expect(computeReorderCycle(orders, "2026-11-20")!.status).toBe("UPCOMING");
    expect(computeReorderCycle(orders, "2026-12-02")!.status).toBe("DUE");
    expect(computeReorderCycle(orders, "2026-12-02")!.daysUntilNext).toBe(-1);
  });
});

describe("groupReorderCycles", () => {
  it("바이어×제품으로 묶고 급한 순 정렬", () => {
    const rows = [
      { buyerId: "b1", productId: "p1", ...o("2026-08-01", 100) },
      { buyerId: "b2", productId: "p1", ...o("2026-06-01", 100) },
      { buyerId: "b2", productId: "p1", ...o("2026-07-01", 100) },
      { buyerId: "b1", productId: "p2", ...o("2026-11-01", 100) },
      { buyerId: "b1", productId: "p2", ...o("2026-12-01", 100) },
    ];
    const g = groupReorderCycles(rows, "2026-12-12");
    expect(g.map((x) => [x.key, x.cycle.status])).toEqual([
      ["b2:p1", "DUE"],
      ["b1:p2", "OK"],
      ["b1:p1", "NEED_DATA"],
    ]);
  });
});
