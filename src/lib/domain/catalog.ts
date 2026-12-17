import { z } from "zod";

/**
 * 제품 카탈로그 항목 (spec 2026-12-17-product-catalog-sheet-design §5).
 * 클라이언트 폼에서도 쓰므로 Node 전용 모듈을 가져오지 않는다.
 */

export type IngredientRow = { name: string; amount: string; effect: string };
export type TestRow = { item: string; result: string; ref: string };
export type ProductImage = { path: string; w: number; h: number };

const cell = (max: number) => z.string().trim().max(max).nullish().transform((v) => v ?? "");

/** 성분·효능 표 행. 이름이 빈 행은 버린다 */
export const ingredientRowsSchema = z
  .array(z.object({ name: cell(200), amount: cell(100), effect: cell(500) }))
  .max(30, "성분은 30행까지 입력할 수 있습니다.")
  .nullish()
  .transform((rows): IngredientRow[] => (rows ?? []).filter((r) => r.name.length > 0));

/** 시험·임상 결과 행. 항목이 빈 행은 버린다 */
export const testRowsSchema = z
  .array(z.object({ item: cell(200), result: cell(300), ref: cell(200) }))
  .max(20, "시험·인증은 20행까지 입력할 수 있습니다.")
  .nullish()
  .transform((rows): TestRow[] => (rows ?? []).filter((r) => r.item.length > 0));

export const productImagesSchema = z
  .array(z.object({ path: z.string(), w: z.number().int().positive(), h: z.number().int().positive() }))
  .nullish()
  .transform((v): ProductImage[] => v ?? []);

/** DB Json 값 읽기 — 형식이 깨졌으면 빈 목록 (화면이 죽지 않게) */
const reader =
  <T>(schema: z.ZodType<T, unknown>) =>
  (v: unknown): T extends unknown[] ? T : never => {
    const r = schema.safeParse(v);
    return (r.success ? r.data : []) as T extends unknown[] ? T : never;
  };
export const readIngredients = reader(ingredientRowsSchema);
export const readTests = reader(testRowsSchema);
export const readImages = reader(productImagesSchema);

export const CERTIFICATIONS = [
  { key: "vegan", ko: "비건 인증", ja: "ヴィーガン認証" },
  { key: "dermatest", ko: "더마테스트 Excellent", ja: "Dermatest Excellent" },
  { key: "irritation", ko: "피부 자극 테스트 완료", ja: "皮膚刺激テスト済み" },
  { key: "clinic", ko: "피부과·약국 입점", ja: "皮膚科・薬局取扱い" },
  { key: "ewg", ko: "EWG 그린 등급", ja: "EWGグリーン等級" },
  { key: "reef", ko: "리프 세이프", ja: "リーフセーフ" },
] as const;
export type CertKey = (typeof CERTIFICATIONS)[number]["key"];
export const CERT_KEYS: readonly CertKey[] = CERTIFICATIONS.map((c) => c.key);

export const ENVIRONMENTS = [
  { key: "dry", ko: "건조한 기후", ja: "乾燥した気候" },
  { key: "aircon", ko: "냉난방 실내", ja: "冷暖房の室内" },
  { key: "humid", ko: "고온다습", ja: "高温多湿" },
  { key: "seasonal", ko: "계절 변화", ja: "季節の変わり目" },
] as const;
export type EnvKey = (typeof ENVIRONMENTS)[number]["key"];
export const ENV_KEYS: readonly EnvKey[] = ENVIRONMENTS.map((e) => e.key);

type Lang = "ko" | "ja";
const labels = (list: readonly { key: string; ko: string; ja: string }[]) => (keys: readonly string[], lang: Lang) =>
  list.filter((i) => keys.includes(i.key)).map((i) => i[lang]);

/** 인증 키 → 라벨 (목록 순서, 모르는 키 제외) */
export const certLabels = labels(CERTIFICATIONS);
/** 사용 환경 키 → 라벨 (목록 순서, 모르는 키 제외) */
export const envLabels = labels(ENVIRONMENTS);

/** 정해진 키만 남기고 중복 제거 */
export const keysSchema = <K extends string>(allowed: readonly K[]) =>
  z
    .array(z.string())
    .nullish()
    .transform((v): K[] => [...new Set((v ?? []).filter((k): k is K => (allowed as readonly string[]).includes(k)))]);

/** 기존 '주요 성분' 글을 표 행으로. 자릿수 쉼표(10,000ppm)에서는 자르지 않는다 */
export function splitIngredients(text: string): IngredientRow[] {
  return text
    .split(/\n|、|，|,(?!\d)/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((name) => ({ name, amount: "", effect: "" }));
}

/**
 * 표 → 기존 '주요 성분' 칸 (키워드 유형 판정·이전 제안서 호환용).
 * 성분명만 「、」로 잇는다 — 함량을 넣으면 키워드 판정이 쉼표에서 숫자를 잘라 엉뚱한 단어가 생긴다.
 */
export function ingredientsToKeyText(rows: IngredientRow[]): string {
  return rows
    .map((r) => r.name.trim())
    .filter(Boolean)
    .join("、");
}

/**
 * 제품등록·수정 저장 시 '주요 성분' 칸은 항상 표에서 만든다.
 * 화면에는 표만 있으므로(예전 글은 표 행으로 미리 채움), 행을 모두 지웠는데 숨은 예전 글로 통과하거나 되살아나지 않게 한다.
 */
export function withDerivedKeyIngredients<T extends { keyIngredients: string; ingredients: IngredientRow[] }>(p: T): T {
  return { ...p, keyIngredients: ingredientsToKeyText(p.ingredients) };
}

// ── 시트 토큰 ──

/** 추측할 수 없는 시트 주소용 토큰 (18바이트 → base64url 24자) */
export function newSheetToken(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export const isSheetToken = (s: string) => /^[A-Za-z0-9_-]{22,64}$/.test(s);

export const sheetUrl = (origin: string, token: string) => `${origin.replace(/\/+$/, "")}/sheet/${token}`;

// ── 이미지 ──

export const MAX_IMAGES = 3;
export const MAX_IMAGE_BYTES = 1_000_000;
export const IMAGE_BUCKET = "product-images";

/** 저장 가능한 이미지 형식 → 확장자. Safari는 canvas WebP 변환을 지원하지 않아 JPEG로 대신한다 */
export const IMAGE_TYPES = { "image/webp": "webp", "image/jpeg": "jpg" } as const;
export const imageExt = (type: string): string | null => IMAGE_TYPES[type as keyof typeof IMAGE_TYPES] ?? null;

/** 파일 앞부분(매직 바이트)으로 실제 형식 판별. 클라이언트가 붙인 형식(file.type)은 믿지 않는다 */
export function sniffImageType(b: Uint8Array): keyof typeof IMAGE_TYPES | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  return null;
}

export const publicImageUrl = (supabaseUrl: string, path: string) =>
  `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${IMAGE_BUCKET}/${path}`;

export const imagePathPrefix = (orgId: string, productId: string) => `${orgId}/${productId}/`;

/** 이 회사·제품 폴더 바로 아래의 webp·jpg 파일인지 (다른 회사 파일 삭제 방지) */
export function isOwnedImagePath(path: string, orgId: string, productId: string): boolean {
  const prefix = imagePathPrefix(orgId, productId);
  return path.startsWith(prefix) && /^[A-Za-z0-9-]+\.(webp|jpg)$/.test(path.slice(prefix.length));
}

export function withImage(list: ProductImage[], img: ProductImage): ProductImage[] {
  if (list.length >= MAX_IMAGES) throw new Error(`이미지는 ${MAX_IMAGES}장까지 올릴 수 있습니다.`);
  return [...list, img];
}

export const withoutImage = (list: ProductImage[], path: string) => list.filter((i) => i.path !== path);

/** 지정한 이미지를 맨 앞(대표)으로 */
export function asCover(list: ProductImage[], path: string): ProductImage[] {
  const hit = list.find((i) => i.path === path);
  return hit ? [hit, ...list.filter((i) => i !== hit)] : list;
}
