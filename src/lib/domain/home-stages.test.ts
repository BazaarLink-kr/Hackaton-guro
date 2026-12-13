import { describe, expect, it } from "vitest";
import { buildStageSummaries, type StageSource } from "./home-stages";
import { computeKpi } from "./outreach";

const base: StageSource = {
  kpi: computeKpi([], []),
  products: [],
  buyers: [],
  segmentCount: 0,
  quotes: [],
  payments: [],
  reorderDue: 0,
  today: "2026-12-13",
};

describe("buildStageSummaries", () => {
  it("데이터가 없으면 첫 등록부터 안내", () => {
    const [p, b, d, i] = buildStageSummaries(base);
    expect(p.todos.map((t) => t.href)).toEqual(["/products/new"]);
    expect(b.todos.map((t) => t.href)).toEqual(["/buyers/segments", "/buyers/new"]);
    expect(d.todos).toEqual([]);
    expect(i.metrics.find((m) => m.key === "replied")?.hint).toBe("회신율 —");
  });

  it("미검증 제품·미제안 바이어·연체·기한 지난 견적·재발주를 할 일로", () => {
    const [p, b, d] = buildStageSummaries({
      ...base,
      products: [
        { assessed: false, outreachCount: 0 },
        { assessed: true, outreachCount: 0 },
        { assessed: true, outreachCount: 2 },
      ],
      buyers: [{ outreachCount: 0 }, { outreachCount: 1 }],
      segmentCount: 2,
      quotes: [
        { status: "SENT", validUntil: "2026-12-01" },
        { status: "SENT", validUntil: "2026-12-31" },
        { status: "ACCEPTED", validUntil: "2026-11-01" },
      ],
      payments: ["OVERDUE", "PAID", "INVOICED"],
      reorderDue: 1,
    });
    expect(p.todos.map((t) => t.label)).toEqual(["미검증 제품 1개 시장성 검증", "아직 제안 안 한 제품 1개"]);
    expect(p.metrics[0]).toMatchObject({ value: 3, hint: "미검증 1" });
    expect(b.todos.map((t) => t.label)).toEqual(["미제안 바이어 1곳 매칭"]);
    expect(d.metrics.map((m) => [m.value, m.hint])).toEqual([
      [2, "기한 지남 1"],
      [3, "미회수 2"],
      [1, undefined],
    ]);
    expect(d.todos.map((t) => t.href)).toEqual(["/orders?status=OVERDUE", "/orders/quotes?status=SENT", "/orders/reorder"]);
  });

  it("회신율은 발송 대비", () => {
    const kpi = computeKpi([], [
      { sendStatus: "SENT", replyStatus: "REPLIED", followUpStatus: null, responseType: "INTERESTED" },
      { sendStatus: "SENT", replyStatus: "NO_REPLY", followUpStatus: null },
      { sendStatus: "SENT", replyStatus: "WAITING", followUpStatus: null },
    ]);
    const i = buildStageSummaries({ ...base, kpi })[3];
    expect(i.metrics.map((m) => [m.value, m.hint])).toEqual([
      [3, undefined],
      [1, "회신율 33.3%"],
      [1, undefined],
    ]);
  });
});
