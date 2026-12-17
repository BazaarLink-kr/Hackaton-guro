import { describe, expect, it } from "vitest";
import {
  asCover,
  certLabels,
  envLabels,
  imageExt,
  sniffImageType,
  ingredientsToKeyText,
  isOwnedImagePath,
  isSheetToken,
  newSheetToken,
  sheetUrl,
  splitIngredients,
  withImage,
  withDerivedKeyIngredients,
  withoutImage,
} from "./catalog";

describe("catalog", () => {
  it("splitIngredients: 자릿수 쉼표에서는 자르지 않는다", () => {
    expect(splitIngredients("Ectoin 10,000ppm、ナイアシンアミド\nCICA, ヒアルロン酸").map((r) => r.name)).toEqual([
      "Ectoin 10,000ppm",
      "ナイアシンアミド",
      "CICA",
      "ヒアルロン酸",
    ]);
    expect(splitIngredients("  ")).toEqual([]);
  });

  it("ingredientsToKeyText: 이름만 、로 잇고 빈 이름은 버린다", () => {
    expect(
      ingredientsToKeyText([
        { name: "Ectoin", amount: "10,000ppm", effect: "保湿" },
        { name: "", amount: "1%", effect: "" },
        { name: "ナイアシンアミド", amount: "", effect: "" },
      ]),
    ).toBe("Ectoin、ナイアシンアミド");
  });

  it("certLabels/envLabels: 목록 순서, 모르는 키 제외", () => {
    expect(certLabels(["ewg", "nope", "vegan"], "ja")).toEqual(["ヴィーガン認証", "EWGグリーン等級"]);
    expect(envLabels(["seasonal", "dry"], "ko")).toEqual(["건조한 기후", "계절 변화"]);
  });

  it("sheet token: 24자 base64url, 형식 검사", () => {
    const t = newSheetToken();
    expect(t).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(newSheetToken()).not.toBe(t);
    for (const bad of ["", "short", "../../etc/passwd", "a".repeat(21), "a b".repeat(10)]) expect(isSheetToken(bad)).toBe(false);
    expect(isSheetToken(t)).toBe(true);
    expect(sheetUrl("https://x.vercel.app/", t)).toBe(`https://x.vercel.app/sheet/${t}`);
  });

  it("isOwnedImagePath: 같은 회사·제품의 webp만", () => {
    expect(isOwnedImagePath("o1/p1/3f2a-9c.webp", "o1", "p1")).toBe(true);
    for (const bad of ["o2/p1/a.webp", "o1/p2/a.webp", "o1/p1/../p2/a.webp", "o1/p1/a.png", "o1/p1/x/a.webp"])
      expect(isOwnedImagePath(bad, "o1", "p1")).toBe(false);
  });

  it("이미지 목록: 추가는 3장까지, 삭제, 대표 지정", () => {
    const a = { path: "a", w: 1, h: 1 },
      b = { path: "b", w: 1, h: 1 },
      c = { path: "c", w: 1, h: 1 };
    expect(asCover([a, b, c], "c").map((i) => i.path)).toEqual(["c", "a", "b"]);
    expect(withoutImage([a, b], "a")).toEqual([b]);
    expect(withImage([a], b)).toEqual([a, b]);
    expect(() => withImage([a, b, c], { path: "d", w: 1, h: 1 })).toThrow();
  });

  it("withDerivedKeyIngredients: 표가 있으면 keyIngredients를 표에서 만들고, 없으면 그대로", () => {
    const p = { keyIngredients: "old", ingredients: [] as { name: string; amount: string; effect: string }[] };
    expect(withDerivedKeyIngredients({ ...p, ingredients: [{ name: "Ectoin", amount: "1%", effect: "" }] }).keyIngredients).toBe("Ectoin");
    expect(withDerivedKeyIngredients(p).keyIngredients).toBe("");
  });

  it("성분 행을 모두 지우고 저장하면 숨은 예전 주요 성분으로 통과하지 않는다", () => {
    expect(withDerivedKeyIngredients({ keyIngredients: "CICA、ヒアルロン酸", ingredients: [] }).keyIngredients).toBe("");
  });

  it("이미지 형식: webp와 jpeg(Safari 대체)만, 확장자 일치", () => {
    expect(imageExt("image/webp")).toBe("webp");
    expect(imageExt("image/jpeg")).toBe("jpg");
    expect(imageExt("image/png")).toBeNull();
    expect(isOwnedImagePath("o1/p1/3f2a-9c.jpg", "o1", "p1")).toBe(true);
    expect(isOwnedImagePath("o1/p1/3f2a-9c.png", "o1", "p1")).toBe(false);
  });

  it("sniffImageType: 파일 앞부분으로 webp·jpeg 판별 (선언된 형식을 믿지 않음)", () => {
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50]);
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(sniffImageType(webp)).toBe("image/webp");
    expect(sniffImageType(jpeg)).toBe("image/jpeg");
    expect(sniffImageType(png)).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
    expect(sniffImageType(new Uint8Array([0x52, 0x49]))).toBeNull();
  });
});
