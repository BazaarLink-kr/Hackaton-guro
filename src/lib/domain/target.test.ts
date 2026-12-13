import { describe, expect, it } from "vitest";
import { formatTargetAge, parseTargetAge, targetLabel } from "./target";

describe("formatTargetAge", () => {
  it("formats single, contiguous, split and open-ended selections", () => {
    expect(formatTargetAge([])).toBe("");
    expect(formatTargetAge([20])).toBe("20代");
    expect(formatTargetAge([30, 20])).toBe("20〜30代");
    expect(formatTargetAge([20, 40])).toBe("20代・40代");
    expect(formatTargetAge([60])).toBe("60代以上");
    expect(formatTargetAge([50, 60])).toBe("50代以上");
    expect(formatTargetAge([10, 20, 40, 50, 60])).toBe("10〜20代・40代以上");
    expect(formatTargetAge([20, 20, 25])).toBe("20代");
  });
});

describe("parseTargetAge", () => {
  it("round-trips formatted values", () => {
    for (const sel of [[20], [20, 30], [20, 40], [60], [50, 60], [10, 20, 40, 50, 60]]) {
      expect(parseTargetAge(formatTargetAge(sel))).toEqual(sel);
    }
  });

  it("reads URL-extracted and Korean variants", () => {
    expect(parseTargetAge("20〜40代")).toEqual([20, 30, 40]);
    expect(parseTargetAge("20~30대")).toEqual([20, 30]);
    expect(parseTargetAge("30대 이상")).toEqual([30, 40, 50, 60]);
    expect(parseTargetAge("")).toEqual([]);
    expect(parseTargetAge(null)).toEqual([]);
  });

  it("returns null for free text it cannot read, so the old value is kept", () => {
    expect(parseTargetAge("20〜30代女性")).toBeNull();
    expect(parseTargetAge("敏感肌の方")).toBeNull();
    expect(parseTargetAge("40〜20代")).toBeNull();
  });
});

describe("targetLabel", () => {
  it("combines age and gender per language", () => {
    expect(targetLabel("20〜30代", "FEMALE", "ja")).toBe("20〜30代女性");
    expect(targetLabel("20〜30代", "UNISEX", "ja")).toBe("20〜30代の男女");
    expect(targetLabel("", "MALE", "ja")).toBe("男性");
    expect(targetLabel("40代以上", null, "ja")).toBe("40代以上");
    expect(targetLabel("20〜30代", "FEMALE", "ko")).toBe("20~30대 여성");
    expect(targetLabel("20代・40代以上", "UNISEX", "ko")).toBe("20대, 40대 이상 남녀 공용");
    expect(targetLabel(null, null, "ko")).toBe("");
  });
});
