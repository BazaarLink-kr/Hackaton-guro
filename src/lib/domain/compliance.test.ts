import { describe, expect, it } from "vitest";
import { COMPLIANCE_ITEM_KEYS, findClaimRisks, summarizeCompliance } from "./compliance";

describe("summarizeCompliance", () => {
  it("기록이 없으면 전부 미점검", () => {
    const s = summarizeCompliance([]);
    expect(s).toMatchObject({ status: "PENDING", pending: COMPLIANCE_ITEM_KEYS.length, clear: 0 });
  });

  it("확인 필요가 하나라도 있으면 NEEDS_REVIEW", () => {
    const rows = COMPLIANCE_ITEM_KEYS.map((item, i) => ({ item, status: i === 0 ? ("NEEDS_REVIEW" as const) : ("CLEAR" as const) }));
    expect(summarizeCompliance(rows).status).toBe("NEEDS_REVIEW");
  });

  it("모두 통과면 CLEAR, 알 수 없는 항목은 무시", () => {
    const rows = [...COMPLIANCE_ITEM_KEYS.map((item) => ({ item, status: "CLEAR" as const })), { item: "old", status: "PENDING" as const }];
    expect(summarizeCompliance(rows)).toMatchObject({ status: "CLEAR", clear: COMPLIANCE_ITEM_KEYS.length, total: COMPLIANCE_ITEM_KEYS.length });
  });
});

describe("findClaimRisks", () => {
  it("치료·소멸·미백 표현을 줄 단위로 찾는다", () => {
    const hits = findClaimRisks("・CICA配合で肌荒れを整えます\n・ニキビが治る\n・シミが消える美白セラム");
    expect(hits).toHaveLength(2);
    expect(hits[0].reasons).toContain("치료 표현 — 의약품 효능");
    expect(hits[1].reasons).toEqual(expect.arrayContaining(["증상 소멸 표현", "미백 — 의약부외품 승인 없으면 사용 불가"]));
  });

  it("화장품 효능 범위 표현은 통과", () => {
    expect(findClaimRisks("肌にうるおいを与える\nキメを整える")).toEqual([]);
  });
});
