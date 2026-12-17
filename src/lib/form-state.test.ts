import { describe, expect, it } from "vitest";
import { effectiveKeywordType, newRow, toFormState, toProductState } from "./form-state";

describe("toProductState catalog", () => {
  it("성분 표가 비면 keyIngredients로 행을 채운다", () => {
    expect(toProductState({ keyIngredients: "Ectoin 10,000ppm、CICA", ingredients: [] }).ingredients.map((r) => r.name)).toEqual([
      "Ectoin 10,000ppm",
      "CICA",
    ]);
    expect(
      toProductState({ keyIngredients: "X", ingredients: [{ name: "Y", amount: "", effect: "" }] }).ingredients.map((r) => r.name),
    ).toEqual(["Y"]);
  });

  it("새 칸 기본값: 문자열은 빈 값, 목록은 빈 배열", () => {
    expect(toProductState({})).toMatchObject({ volume: "", positioning: "", tests: [], certifications: [], environments: [] });
  });
});

const product = {
  name: "시카 세럼",
  nameJa: "シカ鎮静セラム",
  brand: "SAMPLE",
  category: "skincare",
  keyFunctions: "鎮静、保湿",
  keyIngredients: "CICA、ヒアルロン酸",
  targetAge: "",
  targetGender: "" as const,
  targetNeeds: "",
  storyOrigin: "",
  storyOriginJa: "",
  storyPoint: "",
  storyPointJa: "",
  storyUsage: "",
  storyUsageJa: "",
  volume: "",
  positioning: "",
  ingredients: [],
  tests: [],
  certifications: [],
  environments: [],
};

describe("effectiveKeywordType", () => {
  it("infers from product info when auto, keeps the row type when nothing matches", () => {
    expect(effectiveKeywordType({ ...newRow("FUNCTION"), keyword: "ヒアルロン酸 美容液" }, product)).toEqual({ type: "INGREDIENT", inferred: true });
    expect(effectiveKeywordType({ ...newRow("FUNCTION"), keyword: "韓国コスメ" }, product)).toEqual({ type: "FUNCTION", inferred: false });
  });

  it("uses the manually chosen type", () => {
    expect(effectiveKeywordType({ ...newRow("FUNCTION"), keyword: "ヒアルロン酸", typeAuto: false }, product).type).toBe("FUNCTION");
  });
});

describe("toFormState keywords", () => {
  const base = { keyword: "", monthlyVolume: 1000, yoyChangePct: null, source: null, checkedAt: "2026-11-01", yahooWebHits: null, yahooShoppingHits: null, yahooCheckedAt: null };
  const state = toFormState({
    product: { ...product, nameJa: product.nameJa, brand: product.brand, targetAge: null, targetGender: null, targetNeeds: null, storyOrigin: null, storyOriginJa: null, storyPoint: null, storyPointJa: null, storyUsage: null, storyUsageJa: null },
    keywords: [
      { ...base, keyword: "ヒアルロン酸", type: "INGREDIENT", appealFlag: true },
      { ...base, keyword: "ヒアルロン酸 化粧水", type: "FUNCTION", appealFlag: false },
    ],
  });

  it("keeps a stored type that differs from inference as a manual choice", () => {
    expect(state.keywords.map((k) => k.typeAuto)).toEqual([true, false]);
  });

  it("drops the old manual appeal flag (auto selection only) and keeps the stored date", () => {
    expect(state.keywords.every((k) => !k.appealFlag)).toBe(true);
    expect(state.keywords[0].checkedAt).toBe("2026-11-01");
  });
});
