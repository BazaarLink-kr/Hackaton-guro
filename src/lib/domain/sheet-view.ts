import { categoryJa } from "./types";
import { targetLabel, type TargetGender } from "./target";
import { storyLines } from "./brand-story";
import {
  certLabels,
  envLabels,
  publicImageUrl,
  readImages,
  readIngredients,
  readTests,
  splitIngredients,
  type IngredientRow,
  type TestRow,
} from "./catalog";

/** 시트에 필요한 제품 칸 (DB 행 그대로 — Json 칸은 여기서 형식 검사) */
export type SheetSource = {
  name: string;
  nameJa: string | null;
  brand: string | null;
  category: string;
  keyFunctions: string;
  keyIngredients: string;
  targetAge: string | null;
  targetGender: TargetGender | null;
  targetNeeds: string | null;
  storyOrigin: string | null;
  storyOriginJa: string | null;
  storyPoint: string | null;
  storyPointJa: string | null;
  storyUsage: string | null;
  storyUsageJa: string | null;
  volume: string | null;
  positioning: string | null;
  ingredients: unknown;
  tests: unknown;
  certifications: string[];
  environments: string[];
  images: unknown;
};

export type SheetView = {
  title: string;
  /** 한국어 제품명 (일본어명과 다를 때만) */
  subtitle: string | null;
  brand: string | null;
  volume: string | null;
  categoryJa: string;
  positioning: string | null;
  images: { src: string; w: number; h: number }[];
  functions: string[];
  ingredients: IngredientRow[];
  tests: TestRow[];
  certifications: string[];
  target: string | null;
  needs: string | null;
  environments: string[];
  story: string[];
  orgName: string;
};

const clean = (v: string | null | undefined) => (v ?? "").trim() || null;

/** 바이어용 일본어 제품 시트 보기 모델. 비어 있는 항목은 null·빈 배열 (화면에서 칸째 숨김) */
export function toSheetView(p: SheetSource, orgName: string, supabaseUrl: string): SheetView {
  const ja = clean(p.nameJa);
  const ingredients = readIngredients(p.ingredients);
  return {
    title: ja ?? p.name,
    subtitle: ja && ja !== p.name ? p.name : null,
    brand: clean(p.brand),
    volume: clean(p.volume),
    categoryJa: categoryJa(p.category),
    positioning: clean(p.positioning),
    images: readImages(p.images).map((i) => ({ src: publicImageUrl(supabaseUrl, i.path), w: i.w, h: i.h })),
    functions: p.keyFunctions
      .split(/\n|、/)
      .map((s) => s.trim())
      .filter(Boolean),
    ingredients: ingredients.length ? ingredients : splitIngredients(p.keyIngredients),
    tests: readTests(p.tests),
    certifications: certLabels(p.certifications, "ja"),
    target: clean(targetLabel(p.targetAge, p.targetGender, "ja")),
    needs: clean(p.targetNeeds),
    environments: envLabels(p.environments, "ja"),
    story: storyLines(p, "ja"),
    orgName,
  };
}
