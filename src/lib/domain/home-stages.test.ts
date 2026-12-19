import { describe, expect, it } from "vitest";
import { buildStageSummaries, nextAction, type StageSource } from "./home-stages";
import { computeKpi } from "./outreach";

const base: StageSource = {
  kpi: computeKpi([], []),
  products: [],
  buyers: [],
  quotes: [],
  payments: [],
  reorderDue: 0,
  today: "2026-12-13",
};

describe("buildStageSummaries", () => {
  it("데이터가 없으면 첫 등록부터 안내", () => {
    const [p, b, d, i] = buildStageSummaries(base);
    expect(p.todos.map((t) => t.href)).toEqual(["/products/new"]);
    expect(b.href).toBe("/buyers");
    expect(b.todos).toEqual([{ label: "바이어 소개 안내 보기", href: "/buyers" }]);
    expect(d.todos).toEqual([]);
    expect(i.metrics.find((m) => m.key === "replied")?.hint).toBe("답장 비율 —");
  });

  it("미검증 제품·미제안 바이어·연체·기한 지난 견적·재발주를 할 일로", () => {
    const [p, b, d] = buildStageSummaries({
      ...base,
      products: [
        { assessed: false, outreachCount: 0 },
        { assessed: true, outreachCount: 0 },
        { assessed: true, outreachCount: 2 },
      ],
      buyers: [{ outreachCount: 0, introduced: true }, { outreachCount: 1, introduced: false }],
      quotes: [
        { status: "SENT", validUntil: "2026-12-01" },
        { status: "SENT", validUntil: "2026-12-31" },
        { status: "ACCEPTED", validUntil: "2026-11-01" },
      ],
      payments: ["OVERDUE", "PAID", "INVOICED"],
      reorderDue: 1,
    });
    expect(p.todos.map((t) => t.label)).toEqual(["제품 1개, 팔릴지 확인하기", "아직 제안서를 안 만든 제품 1개"]);
    expect(p.metrics[0]).toMatchObject({ value: 3, hint: "확인 전 1" });
    expect(b.todos.map((t) => t.label)).toEqual(["아직 제안 안 한 바이어 1곳 보기"]);
    expect(b.metrics.find((m) => m.key === "introduced")).toMatchObject({ label: "BazaarLink 소개", value: 1 });
    expect(b.metrics.some((m) => m.key === "segments")).toBe(false);
    expect(d.metrics.map((m) => [m.value, m.hint])).toEqual([
      [2, "기한 지남 1"],
      [3, "입금 전 2"],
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
      [1, "답장 비율 33.3%"],
      [1, undefined],
    ]);
  });
});

describe("nextAction", () => {
  it("할 일이 있는 첫 단계의 첫 할 일을 고른다", () => {
    expect(nextAction(buildStageSummaries(base))).toEqual({ label: "첫 제품 등록하기", href: "/products/new" });
    const onlyBuyer = buildStageSummaries({ ...base, products: [{ assessed: true, outreachCount: 1 }] });
    expect(nextAction(onlyBuyer)).toEqual({ label: "바이어 소개 안내 보기", href: "/buyers" });
  });
  it("할 일이 하나도 없으면 null", () => {
    const stages = buildStageSummaries(base).map((s) => ({ ...s, todos: [] }));
    expect(nextAction(stages)).toBeNull();
  });
});