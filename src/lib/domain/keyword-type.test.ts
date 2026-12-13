import { describe, expect, it } from "vitest";
import { inferKeywordType } from "./keyword-type";

const product = {
  name: "[예시] 시카 진정 세럼",
  nameJa: "【サンプル】シカ鎮静セラム",
  brand: "SAMPLE",
  keyIngredients: "CICA（ツボクサエキス）、パンテノール、ヒアルロン酸 2%",
  keyFunctions: "鎮静、保湿、肌荒れケア",
};

describe("inferKeywordType", () => {
  it("product name or brand wins", () => {
    expect(inferKeywordType("シカ鎮静セラム", product)).toBe("PRODUCT_NAME");
    expect(inferKeywordType("sample セラム 口コミ", product)).toBe("PRODUCT_NAME");
  });

  it("does not call a partial name match a product name", () => {
    expect(inferKeywordType("シカ 美容液", product)).toBe("INGREDIENT");
  });

  it("matches ingredients from the product or the common term list", () => {
    expect(inferKeywordType("ヒアルロン酸 美容液", product)).toBe("INGREDIENT");
    expect(inferKeywordType("パンテノール", product)).toBe("INGREDIENT");
    expect(inferKeywordType("ナイアシンアミド 化粧水", product)).toBe("INGREDIENT");
  });

  it("matches functions", () => {
    expect(inferKeywordType("肌荒れケア", product)).toBe("FUNCTION");
    expect(inferKeywordType("毛穴 美容液", product)).toBe("FUNCTION");
  });

  it("returns null instead of guessing", () => {
    expect(inferKeywordType("韓国コスメ おすすめ", product)).toBeNull();
    expect(inferKeywordType("", product)).toBeNull();
    expect(inferKeywordType("美容液", {})).toBeNull();
  });
});
