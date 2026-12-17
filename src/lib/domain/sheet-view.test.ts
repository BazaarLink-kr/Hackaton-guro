import { describe, expect, it } from "vitest";
import { toSheetView, type SheetSource } from "./sheet-view";

const src: SheetSource = {
  name: "핑크 디저트",
  nameJa: null,
  brand: null,
  category: "skincare",
  keyFunctions: "",
  keyIngredients: "",
  targetAge: null,
  targetGender: null,
  targetNeeds: null,
  storyOrigin: null,
  storyOriginJa: null,
  storyPoint: null,
  storyPointJa: null,
  storyUsage: null,
  storyUsageJa: null,
  volume: null,
  positioning: null,
  ingredients: [],
  tests: [],
  certifications: [],
  environments: [],
  images: [],
};

describe("toSheetView", () => {
  it("일본어 라벨·이미지 공개 URL·대표 이미지 순서", () => {
    const v = toSheetView(
      {
        ...src,
        nameJa: "ピンクデザート",
        images: [
          { path: "o/p/a.webp", w: 1200, h: 900 },
          { path: "o/p/b.webp", w: 800, h: 800 },
        ],
        certifications: ["vegan"],
        environments: ["humid"],
        keyFunctions: "くすみケア\n保湿、ハリ",
      },
      "OVERLAPS",
      "https://abc.supabase.co",
    );
    expect(v.title).toBe("ピンクデザート");
    expect(v.subtitle).toBe("핑크 디저트");
    expect(v.categoryJa).toBe("スキンケア");
    expect(v.images.map((i) => i.src)).toEqual([
      "https://abc.supabase.co/storage/v1/object/public/product-images/o/p/a.webp",
      "https://abc.supabase.co/storage/v1/object/public/product-images/o/p/b.webp",
    ]);
    expect(v.certifications).toEqual(["ヴィーガン認証"]);
    expect(v.environments).toEqual(["高温多湿"]);
    expect(v.functions).toEqual(["くすみケア", "保湿", "ハリ"]);
    expect(v.orgName).toBe("OVERLAPS");
  });

  it("빈 항목은 null·빈 배열 (지어내지 않음)", () => {
    const v = toSheetView({ ...src, positioning: "  " }, "X", "https://abc.supabase.co");
    expect(v).toMatchObject({
      subtitle: null,
      brand: null,
      volume: null,
      positioning: null,
      images: [],
      functions: [],
      ingredients: [],
      tests: [],
      certifications: [],
      environments: [],
      target: null,
      needs: null,
      story: [],
    });
    expect(v.title).toBe("핑크 디저트");
  });

  it("성분 표가 비면 keyIngredients에서 이름만 채운다", () => {
    expect(toSheetView({ ...src, keyIngredients: "CICA、ヒアルロン酸" }, "X", "u").ingredients.map((r) => r.name)).toEqual([
      "CICA",
      "ヒアルロン酸",
    ]);
  });

  it("깨진 Json 값은 빈 목록으로", () => {
    const v = toSheetView({ ...src, ingredients: "oops", tests: [{ nope: 1 }], images: null }, "X", "u");
    expect(v).toMatchObject({ ingredients: [], tests: [], images: [] });
  });
});
