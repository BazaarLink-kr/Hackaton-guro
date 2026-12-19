import { describe, expect, it } from "vitest";
import { GRADE_HINT, NAV_HINT, SCORE_CATEGORY_HINT, STEP_HINT, legendHint, navHint } from "./hints";
import { REPLY_LABEL, REPLY_STATUSES, SEND_LABEL, SEND_STATUSES } from "./outreach";
import { scoreGrade } from "./scoring";

const MENU_HREFS = [
  "/",
  "/products",
  "/market",
  "/proposals",
  "/buyers",
  "/buyers/match",
  "/orders/quotes",
  "/orders",
  "/orders/reorder",
  "/insights",
  "/insights/segments",
  "/insights/evidence",
];

describe("툴팁 설명", () => {
  it("모든 메뉴 항목에 한 줄 설명이 있다", () => {
    for (const href of MENU_HREFS) expect(navHint(href).length, href).toBeGreaterThan(5);
  });

  it("모르는 주소는 빈 설명", () => {
    expect(navHint("/nope")).toBe("");
  });

  it("단계 그룹 1~4에 설명이 있다", () => {
    for (const step of [1, 2, 3, 4] as const) expect(STEP_HINT[step].length).toBeGreaterThan(5);
  });

  it("점수 항목·등급마다 설명이 있다", () => {
    for (const key of ["korea", "japanSearch", "fit", "completeness"] as const) expect(SCORE_CATEGORY_HINT[key]).toBeTruthy();
    expect(GRADE_HINT[scoreGrade(80).tone]).toContain("70점 이상");
    expect(GRADE_HINT[scoreGrade(50).tone]).toContain("40~69점");
    expect(GRADE_HINT[scoreGrade(10).tone]).toContain("40점 미만");
  });

  it("상태 목록 설명은 '라벨: 설명' 줄로 묶는다", () => {
    const text = legendHint(SEND_STATUSES, SEND_LABEL, { DRAFT_READY: "아직 보내지 않음", SENT: "메일을 보냄" });
    expect(text).toBe("초안 준비: 아직 보내지 않음\n발송 기록됨: 메일을 보냄");
  });

  it("회신 상태 설명은 모든 상태를 덮는다", async () => {
    const { REPLY_HINT } = await import("./hints");
    for (const s of REPLY_STATUSES) expect(REPLY_HINT[s], REPLY_LABEL[s]).toBeTruthy();
  });

  it("메뉴 이름은 간결한 원래 이름이다 (설명은 툴팁으로)", () => {
    expect(NAV_HINT["/market"]).toContain("점수");
  });
});
