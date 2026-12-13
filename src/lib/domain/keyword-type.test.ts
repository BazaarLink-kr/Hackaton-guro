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

  it("recognizes the brand in Japanese, Latin or glossary form", () => {
    const bellmona = {
      name: "벨모나 퓨어 비타씨 밸런스 세럼",
      nameJa: "ベルモナピュアビタCバランスセラム",
      brand: "BELLMONA",
      keyIngredients: "アスコルビン酸 13%",
      keyFunctions: "トーンケア・ブライトニング",
    };
    expect(inferKeywordType("ベルモナ 美容液", bellmona)).toBe("PRODUCT_NAME");
    expect(inferKeywordType("ベルモナ", bellmona)).toBe("PRODUCT_NAME");
    expect(inferKeywordType("bellmona セラム", bellmona)).toBe("PRODUCT_NAME");
    expect(inferKeywordType("ビタC 美容液", bellmona)).toBe("INGREDIENT");
    expect(inferKeywordType("トリデン 化粧水", { brand: "토리든", nameJa: "トリデン ダイブイン セラム" })).toBe("PRODUCT_NAME");
    expect(inferKeywordType("トリデン", { brand: "토리든", nameJa: "ダイブインセラム" })).toBe("PRODUCT_NAME");
  });

  it("skips brand matching when the brand is empty (null)", () => {
    const noBrand = { name: "벨모나 퓨어 세럼", nameJa: "ベルモナピュアセラム", brand: null, keyIngredients: "", keyFunctions: "" };
    expect(inferKeywordType("ベルモナ 美容液", noBrand)).toBeNull();
    expect(inferKeywordType("ベルモナ 美容液", { ...noBrand, brand: "  " })).toBeNull();
    // 제품명 전체는 브랜드 없이도 제품명
    expect(inferKeywordType("ベルモナピュアセラム", noBrand)).toBe("PRODUCT_NAME");
  });

  it("does not treat an ingredient-led name prefix as a brand", () => {
    expect(inferKeywordType("シカ鎮静 美容液", product)).toBe("INGREDIENT");
  });

  it("returns null instead of guessing", () => {
    expect(inferKeywordType("韓国コスメ おすすめ", product)).toBeNull();
    expect(inferKeywordType("", product)).toBeNull();
    expect(inferKeywordType("美容液", {})).toBeNull();
  });
});
