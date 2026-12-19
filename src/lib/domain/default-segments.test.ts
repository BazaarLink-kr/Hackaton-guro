import { describe, expect, it } from "vitest";
import { DEFAULT_SEGMENTS } from "./default-segments";

describe("DEFAULT_SEGMENTS", () => {
  it("8개, 이름 중복 없음, 우선순위 A/B/C", () => {
    expect(DEFAULT_SEGMENTS).toHaveLength(8);
    expect(new Set(DEFAULT_SEGMENTS.map((s) => s.name)).size).toBe(8);
    expect(DEFAULT_SEGMENTS.every((s) => ["A", "B", "C"].includes(s.priority))).toBe(true);
  });
  it("기타를 뺀 채널 유형 4종마다 최소 1개", () => {
    for (const c of ["WHOLESALER", "DISTRIBUTOR_TRADER", "RETAIL_VARIETY_DRUG", "EC_PLATFORM"]) {
      expect(DEFAULT_SEGMENTS.some((s) => s.channelType === c)).toBe(true);
    }
  });
});