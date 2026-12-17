# 제품 카탈로그 항목 + 바이어용 제품 시트 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**목표:** 제품등록에 카탈로그 항목을 추가한다. 항목은 용량, 한 줄 소개, 이미지, 성분·효능, 시험·인증, 사용 환경이다. 제품마다 공개 일본어 제품 시트 `/sheet/[token]`을 두고, 제안 초안 본문에 그 링크를 넣는다.

**구조:**
- **순수 도메인 함수:** `src/lib/domain/catalog.ts` 한 곳에 둔다. 라벨, 성분 변환, 토큰, 이미지 목록, 시트 보기 모델이 여기에 들어간다. 모두 단위 테스트한다.
- **Product 칼럼 추가:** 마이그레이션 1개로 칼럼만 더한다.
- **이미지:** 브라우저에서 WebP로 줄인다. 그다음 server action이 서비스 키로 Supabase Storage 공개 버킷에 올린다.
- **시트:** 로그인 없는 서버 컴포넌트 페이지다.
- **제안 초안:** `buildProposal`에 선택 인자 `sheetUrl`을 더한다.

**기술 스택:** Next.js 16.5.1 (App Router, Cache Components, `proxy.ts`) · React 19.3 · Prisma 7.10 · Zod 4 · `@supabase/supabase-js` 2.120 · Vitest 5

**Spec:** `docs/superpowers/specs/2026-12-17-product-catalog-sheet-design.md`

## Global Constraints

- **Next.js 문서 확인:** Next 16.5는 학습 데이터와 다르다. 라우트, metadata, server action, `headers()`를 쓰기 전에 `node_modules/next/dist/docs/`의 해당 문서를 읽는다(AGENTS.md).
- **DB 변경:** 칼럼 추가만 한다. 기존 칼럼 삭제나 이름 변경은 하지 않는다.
- **운영 Supabase 반영:** `npx prisma migrate deploy`로만 하고, **사용자 승인 뒤** 실행한다. `migrate dev`나 `db push`는 운영 DB에 쓰지 않는다. 실행 전 `DATABASE_URL`, `DIRECT_URL`이 가리키는 곳을 확인하고, 값은 출력하지 않는다.
- **비밀값:** `SUPABASE_SERVICE_ROLE_KEY`는 `server-only` 파일에서만 읽는다. 클라이언트 번들과 로그에 넣지 않는다.
- **이미지 크기:** 긴 변 1200px, WebP 품질 0.8로 줄인다. 1장 1MB를 넘으면 서버가 거부하고, 제품당 최대 3장이다.
- **이미지 표시:** Vercel 이미지 최적화(`next/image` 원격)를 쓰지 않고 `<img>`를 쓴다.
- **시트 화면:** 일본어로 만들고 `noindex`를 붙인다. 판매자 담당자 연락처는 넣지 않는다. 회사명과 "BazaarLink"만 둔다.
- **데이터 정직성:** 입력값만 보여 준다. 빈 항목은 숨기고 "—"로 채우지 않는다.
- **보기 전용 계정:** 데모 계정은 쓰기 동작을 전부 거부한다(`requireWritable`).
- **테스트 실행:** PowerShell에서 대문자 `C:` 경로로 `cd C:\work\tradefin\hackaton-guro; npx vitest run`을 쓴다(소문자 경로는 'config' 오류).

## Review Focus

1. **토큰 형식 검사:** 시트 토큰이 아닌 문자열(짧은 값, `../`, 공백)로 `/sheet/...`을 열면 DB 조회 없이 404여야 한다. → Task 1 `isSheetToken` 테스트, Task 5 페이지에서 사용
2. **이미지 경로 검사:** 다른 회사나 다른 제품의 경로를 `removeProductImage`에 넘기면 저장소에서 지우지 않고 거부해야 한다. → Task 1 `isOwnedImagePath` 테스트
3. **기존 제품 호환:** 성분 표가 비고 `keyIngredients`만 있는 기존 제품이 있다.
   - 수정 화면에서 표가 미리 채워져야 한다.
   - 시장성 검증 저장(`validateRequired`)이 계속 통과해야 한다.
   - → Task 2 `toProductState`와 `validateProduct` 테스트
4. **자릿수 쉼표:** "Ectoin 10,000ppm、ナイアシンアミド"는 두 행으로 나뉘어야 한다(세 행이 아니다). → Task 1 `splitIngredients` 테스트
5. **한/일 줄 대응:** 새 항목과 시트 줄이 있어도 JA와 KO 초안의 줄 수가 같아야 한다(기존 1:1 테스트). → Task 4 테스트

---

### Task 0: 브랜치 정리

**Files:** 없음 (git 작업만)

- [ ] **Step 1: 시안 작업 보관**
  - 시안 파일만 보관한다. 스펙과 계획 문서는 보관하지 않는다.
  - `git stash push -u -m "spike/product-mockups 시안" -- src/proxy.ts public/mockups "src/app/(mockups)" src/components/mockups`
  - 시트 디자인은 나중에 `git show "stash@{0}^3:src/components/mockups/product-mockup-a.tsx"`(SheetPreview)로 꺼내 참고한다.
- [ ] **Step 2: 새 작업 브랜치 만들기**
  - `git checkout main; git pull; git checkout -b feat/product-catalog-sheet`
  - 기대 결과: `git status`에 스펙과 계획 문서 두 개만 untracked로 남는다.
- [ ] **Step 3: 커밋** `docs: 제품 카탈로그 시트 설계·계획`

### Task 1: 카탈로그 도메인 함수

**Files:**
- Create: `src/lib/domain/catalog.ts`
- Test: `src/lib/domain/catalog.test.ts`

**Interfaces:**
- Produces:
  - `type IngredientRow = { name: string; amount: string; effect: string }`
  - `type TestRow = { item: string; result: string; ref: string }`
  - `type ProductImage = { path: string; w: number; h: number }`
  - `CERTIFICATIONS: readonly { key: CertKey; ko: string; ja: string }[]`, `CERT_KEYS`
  - `ENVIRONMENTS` (같은 형태), `ENV_KEYS`
  - `certLabels(keys: string[], lang: "ko"|"ja"): string[]`: 모르는 키는 버린다. 순서는 목록 순서를 따른다.
  - `envLabels(keys, lang)`: 같은 규칙
  - `splitIngredients(text: string): IngredientRow[]`
  - `ingredientsToKeyText(rows: IngredientRow[]): string`
  - `MAX_IMAGES = 3`, `MAX_IMAGE_BYTES = 1_000_000`, `IMAGE_BUCKET = "product-images"`
  - `newSheetToken(): string`, `isSheetToken(s: string): boolean`
  - `sheetUrl(origin: string, token: string): string`
  - `publicImageUrl(supabaseUrl: string, path: string): string`
  - `imagePathPrefix(orgId, productId): string`, `isOwnedImagePath(path, orgId, productId): boolean`
  - `withImage(list, img)`, `withoutImage(list, path)`, `asCover(list, path)`: 모두 새 배열을 돌려준다.
  - `toSheetView(p: SheetSource, orgName: string, supabaseUrl: string): SheetView` (Task 5에서 씀)

정해진 값:
- **인증 키·라벨** (ko / ja):
  - `vegan` 비건 인증 / ヴィーガン認証
  - `dermatest` 더마테스트 Excellent / Dermatest Excellent
  - `irritation` 피부 자극 테스트 완료 / 皮膚刺激テスト済み
  - `clinic` 피부과·약국 입점 / 皮膚科・薬局取扱い
  - `ewg` EWG 그린 등급 / EWGグリーン等級
  - `reef` 리프 세이프 / リーフセーフ
- **환경 키·라벨:**
  - `dry` 건조한 기후 / 乾燥した気候
  - `aircon` 냉난방 실내 / 冷暖房の室内
  - `humid` 고온다습 / 高温多湿
  - `seasonal` 계절 변화 / 季節の変わり目
- **`splitIngredients`의 구분자:** `/\n|、|，|,(?!\d)/`. 앞뒤 공백을 지우고 빈 값은 버린다. 각 값은 `{ name, amount: "", effect: "" }`가 된다.
- **`ingredientsToKeyText`:** 이름이 빈 행은 버리고 **성분명만** `、`로 잇는다.
  - 스펙 5장은 "성분명 함량"이지만 여기서는 Ruling으로 성분명만 쓴다.
  - 이유: `keyword-type.ts`의 `tokens()`는 쉼표에서도 자른다. 그래서 "10,000ppm"이 `10`과 `000ppm` 같은 잘못된 단어가 된다. 함량은 표(`ingredients`)에 그대로 남는다.
- **`newSheetToken`:** `crypto.randomBytes(18).toString("base64url")`이며 24자다. `isSheetToken`: `/^[A-Za-z0-9_-]{22,64}$/`
- **`sheetUrl`:** origin 끝의 `/`를 지우고 `${origin}/sheet/${token}`을 만든다.
- **`publicImageUrl`:** `${supabaseUrl}/storage/v1/object/public/product-images/${path}`
- **`imagePathPrefix`:** `${orgId}/${productId}/`
- **`isOwnedImagePath`:** 접두사가 일치하고, 나머지 부분이 `/^[A-Za-z0-9-]+\.webp$/`여야 한다(`..`나 `/` 불가).

- [ ] **Step 1: 실패하는 테스트 작성** (`catalog.test.ts`)

```ts
it("splitIngredients: 자릿수 쉼표에서는 자르지 않는다", () => {
  expect(splitIngredients("Ectoin 10,000ppm、ナイアシンアミド\nCICA, ヒアルロン酸").map((r) => r.name))
    .toEqual(["Ectoin 10,000ppm", "ナイアシンアミド", "CICA", "ヒアルロン酸"]);
  expect(splitIngredients("  ")).toEqual([]);
});
it("ingredientsToKeyText: 이름만 、로 잇고 빈 이름은 버린다", () => {
  expect(ingredientsToKeyText([{ name: "Ectoin", amount: "10,000ppm", effect: "保湿" }, { name: "", amount: "1%", effect: "" }, { name: "ナイアシンアミド", amount: "", effect: "" }]))
    .toBe("Ectoin、ナイアシンアミド");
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
  expect(sheetUrl("https://x.vercel.app/", t)).toBe(`https://x.vercel.app/sheet/${t}`);
});
it("isOwnedImagePath: 같은 회사·제품의 webp만", () => {
  expect(isOwnedImagePath("o1/p1/3f2a-9c.webp", "o1", "p1")).toBe(true);
  for (const bad of ["o2/p1/a.webp", "o1/p2/a.webp", "o1/p1/../p2/a.webp", "o1/p1/a.png", "o1/p1/x/a.webp"])
    expect(isOwnedImagePath(bad, "o1", "p1")).toBe(false);
});
it("이미지 목록: 추가는 3장까지, 삭제, 대표 지정", () => {
  const a = { path: "a", w: 1, h: 1 }, b = { path: "b", w: 1, h: 1 }, c = { path: "c", w: 1, h: 1 };
  expect(asCover([a, b, c], "c").map((i) => i.path)).toEqual(["c", "a", "b"]);
  expect(withoutImage([a, b], "a")).toEqual([b]);
  expect(() => withImage([a, b, c], { path: "d", w: 1, h: 1 })).toThrow();
});
```

- [ ] **Step 2: 실행해서 실패 확인**
  - 실행: `npx vitest run src/lib/domain/catalog.test.ts`
  - 기대 결과: FAIL (모듈 없음)
- [ ] **Step 3: `catalog.ts` 구현** (위 Interfaces와 정해진 값대로, `toSheetView`는 Task 5)
- [ ] **Step 4: 다시 실행해서 통과 확인**
  - 기대 결과: PASS
- [ ] **Step 5: 커밋** `feat(catalog): 카탈로그 항목 도메인 함수 (라벨·성분·토큰·이미지 경로)`

### Task 2: DB 칼럼 + 입력 스키마 + 폼 상태

**Files:**
- Modify: `prisma/schema.prisma` (`model Product`)
- Create: `prisma/migrations/20261217090000_product_catalog/migration.sql`
- Modify: `src/lib/domain/types.ts` (`productSchema`, `validateProduct`)
- Modify: `src/lib/form-state.ts` (`FormState["product"]`, `toProductState`)
- Modify: `src/lib/assessments.ts` (`toInput`의 product에 새 필드)
- Test: `src/lib/domain/domain.test.ts`, `src/lib/form-state.test.ts`

**Interfaces:**
- Consumes: Task 1의 `CERT_KEYS`, `ENV_KEYS`, `splitIngredients`, `IngredientRow`, `TestRow`
- Produces:
  - `ProductInput`에 필드 추가: `volume: string|null`, `positioning: string|null`, `ingredients: IngredientRow[]`, `tests: TestRow[]`, `certifications: CertKey[]`, `environments: EnvKey[]`
  - `images`와 `sheetToken`은 스키마에 넣지 않는다. 별도 action에서만 바꾼다.
  - `FormState["product"]`에 같은 이름으로 추가한다. 문자열 필드는 `""`, 배열은 그대로다.

DB 칼럼 (스펙 5장):
- `volume TEXT`, `positioning TEXT`
- `ingredients JSONB NOT NULL DEFAULT '[]'`, `tests JSONB NOT NULL DEFAULT '[]'`
- `certifications TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]`, `environments TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]`
- `images JSONB NOT NULL DEFAULT '[]'`
- `sheetToken TEXT` + 고유 인덱스 `Product_sheetToken_key`
- 마이그레이션 SQL 작성 방법: 로컬 `npx prisma dev` DB에서 `prisma migrate dev --create-only`로 만든다. 또는 손으로 쓰고 `prisma migrate diff`로 대조한다. 운영 DB에는 실행하지 않는다.

Zod 규칙:
- `volume`: `text(50)`
- `positioning`: `text(300)`
- `ingredients`: `{ name: trim max 200, amount: trim max 100, effect: trim max 500 }` 배열, 최대 30행. 변환할 때 name이 빈 행은 버린다.
- `tests`: `{ item max 200, result max 300, ref max 200 }`, 최대 20행. item이 빈 행은 버린다.
- `certifications`/`environments`: `z.array(z.string()).transform(keys => keys.filter(k => KEYS.includes(k)))`, 중복은 제거한다.
- 새 필드는 모두 `.nullish()`이고 기본값은 `[]` 또는 `null`이다. 기존 호출부(`createAssessment`가 DB 제품을 그대로 넘김)도 통과해야 한다.
- `validateProduct`: 기존 `"주요 성분을 입력하세요."` 대신, `ingredients.length === 0 && !keyIngredients`이면 `"성분을 1개 이상 입력하세요."`를 낸다.

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
// domain.test.ts
it("productSchema: 빈 성분·시험 행은 버리고 모르는 인증 키는 제외", () => {
  const p = productSchema.parse({ ...baseProduct, ingredients: [{ name: "Ectoin", amount: "10,000ppm", effect: "" }, { name: " ", amount: "", effect: "" }],
    tests: [{ item: "", result: "x", ref: "" }], certifications: ["vegan", "zzz", "vegan"], environments: ["dry"] });
  expect(p.ingredients).toHaveLength(1);
  expect(p.tests).toEqual([]);
  expect(p.certifications).toEqual(["vegan"]);
});
it("productSchema: 새 필드가 없는 기존 제품도 통과한다", () => {
  const p = productSchema.parse(baseProduct);
  expect(p).toMatchObject({ volume: null, ingredients: [], certifications: [] });
});
it("validateProduct: 성분 표 또는 기존 주요 성분 중 하나가 있으면 통과", () => {
  expect(validateProduct(productSchema.parse({ ...baseProduct, keyIngredients: "", ingredients: [] }))).toContain("성분을 1개 이상 입력하세요.");
  expect(validateProduct(productSchema.parse({ ...baseProduct, keyIngredients: "CICA" }))).toEqual([]);
  expect(validateProduct(productSchema.parse({ ...baseProduct, keyIngredients: "", ingredients: [{ name: "CICA", amount: "", effect: "" }] }))).toEqual([]);
});
// form-state.test.ts
it("toProductState: 성분 표가 비면 keyIngredients로 행을 채운다", () => {
  expect(toProductState({ keyIngredients: "Ectoin 10,000ppm、CICA", ingredients: [] }).ingredients.map((r) => r.name)).toEqual(["Ectoin 10,000ppm", "CICA"]);
  expect(toProductState({ keyIngredients: "X", ingredients: [{ name: "Y", amount: "", effect: "" }] }).ingredients.map((r) => r.name)).toEqual(["Y"]);
});
```

`baseProduct`는 `domain.test.ts`에 있는 기존 `full.product` 픽스처를 재사용한다.

- [ ] **Step 2: 실행해서 실패 확인**
  - 실행: `npx vitest run src/lib/domain/domain.test.ts src/lib/form-state.test.ts`
  - 기대 결과: 새 테스트 FAIL
- [ ] **Step 3: 스키마, 마이그레이션, 폼 상태 구현**
  - `schema.prisma`, `migration.sql`, `types.ts`, `form-state.ts`, `toInput`을 바꾼다.
  - `npx prisma generate`를 실행한다.
- [ ] **Step 4: 테스트와 타입 검사**
  - 실행: `npx vitest run`, `npx tsc --noEmit`
  - 기대 결과: 전부 PASS, 타입 오류 0
- [ ] **Step 5: 커밋** `feat(product): 카탈로그 항목 칼럼·입력 스키마 (용량·한 줄 소개·성분표·시험·인증·사용 환경)`

### Task 3: 시트 토큰과 저장 동작

**Files:**
- Create: `src/lib/request-origin.ts` (`server-only`)
  - `(auth)/actions.ts`의 `origin()` 본문을 그대로 옮겨 `export async function requestOrigin(): Promise<string>`로 만든다.
  - auth actions도 이 함수를 쓰게 바꾼다.
- Create: `src/lib/product-sheet.ts` (`server-only`)
  - `ensureSheetToken(productId: string): Promise<string>`: 토큰이 없으면 만들어 저장한다.
  - `productSheetUrl(productId: string): Promise<string>`: `sheetUrl(await requestOrigin(), await ensureSheetToken(id))`
  - `getProductBySheetToken(token: string)`: `isSheetToken`이 아니면 `null`을 돌려주고 DB를 조회하지 않는다. 결과에는 `organization: { select: { name: true } }`를 포함한다.
- Modify: `src/app/(app)/products/actions.ts`
  - `parse()`에서 `ingredients`가 있으면 `keyIngredients = ingredientsToKeyText(ingredients)`로 덮어쓴다.
  - `createProduct`는 `sheetToken: newSheetToken()`을 저장한다.
  - `createProduct`는 **redirect하지 않고** `Promise<{ ok: true; id: string } | { ok: false; errors: string[] }>`를 돌려준다. 클라이언트가 이미지를 올린 뒤 `/market/${id}`로 이동하기 때문이다.
  - 신규 `regenerateSheetToken(productId: string): Promise<ActionResult>`: `requireWritable`과 `owns.product`를 검사한 뒤 새 토큰을 저장하고 `revalidatePath`를 부른다.
- Test: `src/lib/domain/catalog.test.ts`에 추가

`parse()`의 keyIngredients 처리는 순수 함수 `withDerivedKeyIngredients(p: ProductInput): ProductInput`로 만든다. 위치는 `catalog.ts`다.

- [ ] **Step 1: 실패하는 테스트**

```ts
it("withDerivedKeyIngredients: 표가 있으면 keyIngredients를 표에서 만들고, 없으면 그대로", () => {
  expect(withDerivedKeyIngredients({ ...p, keyIngredients: "old", ingredients: [{ name: "Ectoin", amount: "1%", effect: "" }] }).keyIngredients).toBe("Ectoin");
  expect(withDerivedKeyIngredients({ ...p, keyIngredients: "old", ingredients: [] }).keyIngredients).toBe("old");
});
```

- [ ] **Step 2: 실패 확인** → **Step 3: 구현**
  - 위 파일들을 만들거나 고친다. `ProductForm`은 `createProduct`가 `id`를 돌려주므로 성공하면 `router.push`로 이동하게 임시 수정한다(Task 6에서 완성).
- [ ] **Step 4:** `npx vitest run`, `npx tsc --noEmit` → PASS
- [ ] **Step 5: 커밋** `feat(product): 제품 시트 토큰 발급·재발급, 성분표에서 주요 성분 자동 생성`

### Task 4: 제안 초안에 카탈로그 항목과 시트 링크

**Files:**
- Modify: `src/lib/domain/proposal-ja.ts`
  - 시그니처: `buildProposal(input, lang, opts: { sheetUrl?: string | null } = {})`
  - `generateJa(input, opts?)`
- Modify: `src/lib/domain/proposal-ko.ts`
  - `generateKo(input, opts?)`
- Modify: 호출부 3곳
  - `assessments/actions.ts` `createAssessment`, `regenerateDraft`
  - `proposals/actions.ts` `createProposal`
  - 각각 `{ sheetUrl: await productSheetUrl(productId) }`를 넘긴다.
- Test: `src/lib/domain/domain.test.ts`

「■ 製品・ターゲット概要」 줄 구성 (JA / KO, 순서대로):
1. `・製品名：…` (기존)
2. `・容量：{volume}` / `・용량: {volume}`
3. `・特長：{positioning}` / `・특징: {positioning}`
4. `・カテゴリ：…` (기존)
5. `・主な機能：…` (기존)
6. 성분
   - 성분 표가 있으면: `・主要成分：` / `・주요 성분:` 한 줄 다음에 행마다 `　{name}{amount ? " " + amount : ""}{effect ? "：" + effect : ""}`를 쓴다. KO는 `: `를 쓰고, 행 앞은 전각 공백이다.
   - 표가 없으면 기존 `・主要成分：{keyIngredients}` 줄을 쓴다.
7. 타겟, 니즈 (기존)
8. `・使用環境：{envLabels ja を「、」で}` / `・사용 환경: {envLabels ko를 ", "로}`

새 섹션 「■ 試験・認証」 / 「■ 시험·인증」은 「韓国での販売実績」 바로 앞에 둔다.
- 시험 행: `・{item}：{result}` + ref가 있으면 `（{ref}）`
  - KO: `・{item}: {result} ({ref})`
- 인증: `・認証：{certLabels ja 、}` / `・인증: {certLabels ko ", "}`
- 둘 다 없으면 섹션째 생략한다(`section()`이 처리).

시트 줄은 CTA `詳細資料・全成分表…` 바로 앞에 둔다.
- `製品シート（画像・成分表）：{sheetUrl}` / `제품 시트(이미지·성분표): {sheetUrl}`
- 그 뒤에 빈 줄을 하나 넣는다. `sheetUrl`이 없으면 생략한다.

- [ ] **Step 1: 실패하는 테스트**

```ts
const catalog = parse({ ...full, product: { ...full.product, volume: "30ml", positioning: "くすみケア美容液",
  ingredients: [{ name: "Ectoin", amount: "10,000ppm", effect: "保湿・バリア" }, { name: "ナイアシンアミド", amount: "", effect: "" }],
  tests: [{ item: "肌のツヤ改善", result: "使用4週後 改善", ref: "KDRI-2025-1408" }], certifications: ["vegan"], environments: ["dry", "aircon"] } });
it("카탈로그 항목이 개요·시험인증 섹션에 들어간다", () => {
  const ja = generateJa(catalog).body;
  expect(ja).toContain("・容量：30ml");
  expect(ja).toContain("・特長：くすみケア美容液");
  expect(ja).toContain("・主要成分：\n　Ectoin 10,000ppm：保湿・バリア\n　ナイアシンアミド");
  expect(ja).toContain("・使用環境：乾燥した気候、冷暖房の室内");
  expect(ja).toContain("■ 試験・認証\n・肌のツヤ改善：使用4週後 改善（KDRI-2025-1408）\n・認証：ヴィーガン認証");
});
it("시트 링크는 넘겼을 때만, CTA 앞에", () => {
  const ja = generateJa(catalog, { sheetUrl: "https://x.app/sheet/T" }).body;
  expect(ja).toMatch(/製品シート（画像・成分表）：https:\/\/x\.app\/sheet\/T\n\n詳細資料/);
  expect(generateKo(catalog, { sheetUrl: "https://x.app/sheet/T" }).body).toContain("제품 시트(이미지·성분표): https://x.app/sheet/T");
  expect(generateJa(catalog).body).not.toContain("製品シート");
});
it("카탈로그 항목·시트 링크가 있어도 JA/KO 줄 수가 같다", () => {
  const o = { sheetUrl: "https://x.app/sheet/T" };
  expect(generateJa(catalog, o).body.split("\n").length).toBe(generateKo(catalog, o).body.split("\n").length);
});
it("새 항목이 없는 기존 제품은 본문이 바뀌지 않는다", () => {
  expect(generateJa(parse(full)).body).toBe(LEGACY_JA_BODY);
});
```

`LEGACY_JA_BODY`는 Step 1에서 **구현을 바꾸기 전** 현재 `generateJa(parse(full)).body`를 인라인 스냅샷(`toMatchInlineSnapshot`)으로 고정해 만든다. 이 테스트는 지금 통과해야 한다(회귀 방지용).

- [ ] **Step 2: 실패 확인** → **Step 3: 구현** → **Step 4:** `npx vitest run`, `npx tsc --noEmit` → PASS
- [ ] **Step 5: 커밋** `feat(proposal): 제안 초안에 용량·성분 효능·시험 인증·사용 환경·제품 시트 링크`

### Task 5: 공개 제품 시트 `/sheet/[token]`

**Files:**
- Modify: `src/lib/domain/catalog.ts` (`SheetSource`, `SheetView`, `toSheetView`)
- Create: `src/app/sheet/[token]/page.tsx`
  - `(app)` 그룹 밖에 두어 앱 셸과 로그인 없이 연다.
  - `lang="ja"` 래퍼, `metadata.robots = { index: false, follow: false }`, 제목은 `generateMetadata`로 만든다.
  - Cache Components이므로 다른 동적 페이지처럼 `Suspense` + `connection()` 패턴을 쓴다.
  - 토큰이 맞지 않거나 제품이 없으면 `notFound()`.
- Create: `src/components/sheet/product-sheet.tsx`
  - `SheetView`만 받는 표시 컴포넌트다.
  - 레이아웃은 시안 A의 `SheetPreview`를 참고한다(Task 0의 stash).
  - 구성 순서: 카테고리 띠 → 제품명·용량·브랜드 → 한 줄 소개 → 이미지(대표 크게, 나머지 작게) → 主な機能 → 成分・効能 표 → 試験・認証 → ターゲット・使用環境 → ブランドストーリー → 하단 `{orgName} · BazaarLink`
  - 이미지는 `<img loading="lazy" width height alt>`로 넣는다.
  - 390px에서 표가 넘치면 가로 스크롤 대신 행을 세로로 쌓는다.
- Modify: `src/proxy.ts` — `PUBLIC_PATHS`에 `"/sheet"`를 추가한다.
- Test: `catalog.test.ts`

`SheetView`의 형태:

```ts
type SheetView = {
  title: string; subtitle: string | null /* 한국어명, nameJa와 다를 때만 */; brand: string | null; volume: string | null;
  categoryJa: string; positioning: string | null; images: { src: string; w: number; h: number }[];
  functions: string[] /* keyFunctions를 줄바꿈·、로 나눔 */; ingredients: IngredientRow[] /* 비면 keyIngredients 분해 */;
  tests: TestRow[]; certifications: string[] /* ja 라벨 */; target: string | null /* targetLabel ja */; needs: string | null;
  environments: string[]; story: string[] /* storyLines(p,"ja") */; orgName: string;
};
```

- [ ] **Step 1: 실패하는 테스트**

```ts
it("toSheetView: 일본어 라벨·이미지 공개 URL·대표 이미지 순서", () => {
  const v = toSheetView({ ...src, nameJa: "ピンクデザート", name: "핑크 디저트", images: [{ path: "o/p/a.webp", w: 1200, h: 900 }],
    certifications: ["vegan"], environments: ["humid"] }, "OVERLAPS", "https://abc.supabase.co");
  expect(v.title).toBe("ピンクデザート");
  expect(v.subtitle).toBe("핑크 디저트");
  expect(v.images[0].src).toBe("https://abc.supabase.co/storage/v1/object/public/product-images/o/p/a.webp");
  expect(v.certifications).toEqual(["ヴィーガン認証"]);
  expect(v.environments).toEqual(["高温多湿"]);
});
it("toSheetView: 빈 항목은 null·빈 배열 (지어내지 않음)", () => {
  const v = toSheetView({ ...src, volume: null, positioning: "", tests: [], images: [] }, "X", "https://abc.supabase.co");
  expect(v).toMatchObject({ volume: null, positioning: null, tests: [], images: [] });
});
it("toSheetView: 성분 표가 비면 keyIngredients에서 이름만 채운다", () => {
  expect(toSheetView({ ...src, ingredients: [], keyIngredients: "CICA、ヒアルロン酸" }, "X", "u").ingredients.map((r) => r.name)).toEqual(["CICA", "ヒアルロン酸"]);
});
```

`src`는 테스트 파일 안의 최소 제품 픽스처다. 모든 필드를 null 또는 빈 값으로 채운다.

- [ ] **Step 2: 실패 확인** → **Step 3: 구현**
  - `toSheetView`, 페이지, 컴포넌트, proxy를 만든다.
  - 내부에서 `Json` → 배열로 바꿀 때는 Task 2의 zod 행 스키마로 `safeParse`한다. 깨진 값은 빈 배열로 둔다.
- [ ] **Step 4: 테스트와 화면 확인**
  - `npx vitest run`과 `npx tsc --noEmit`이 PASS해야 한다.
  - 로그아웃 상태 브라우저에서 확인한다.
    - `/sheet/abc`는 404
    - 실제 토큰은 시트가 나온다(로컬 DB 제품이 없으면 Task 7에서 확인).
- [ ] **Step 5: 커밋** `feat(sheet): 바이어용 공개 제품 시트 (일본어, noindex)`

### Task 6: 이미지 업로드와 B안 등록 화면

**Files:**
- Create: `src/lib/image-resize.ts` (client)
  - `fitWithin(w: number, h: number, max = 1200): { w: number; h: number }`: 비율을 유지하고, 작은 이미지는 키우지 않는다.
  - `resizeToWebp(file: File): Promise<{ blob: Blob; w: number; h: number }>`
    - `createImageBitmap` → canvas → `toBlob("image/webp", 0.8)`
    - 결과가 `MAX_IMAGE_BYTES`를 넘으면 품질 0.6으로 한 번 다시 만든다.
- Create: `src/lib/product-images.ts` (`server-only`)
  - `storage()`: 서비스 키 클라이언트. `admin.ts`와 같은 옵션을 쓰고, 키가 없으면 `null`.
  - `ensureBucket()`: `getBucket` 실패 시 `createBucket(IMAGE_BUCKET, { public: true, fileSizeLimit: MAX_IMAGE_BYTES, allowedMimeTypes: ["image/webp"] })`. 운영 대시보드 수작업이 필요 없게 한다.
  - `putImage(path, blob)`, `deleteImages(paths: string[])`
- Create: `src/app/(app)/products/image-actions.ts` (`"use server"`)
  - `uploadProductImage(productId: string, fd: FormData): Promise<{ ok: true; images: ProductImage[] } | { ok: false; errors: string[] }>`
    - fd 항목: `file`(Blob), `w`, `h`
    - 검사 순서: `requireWritable` → `owns.product` → 장수 < `MAX_IMAGES` → `type === "image/webp"` → `size <= MAX_IMAGE_BYTES` → w·h가 1~4000 정수
    - 경로: `imagePathPrefix(orgId, id) + randomUUID() + ".webp"`
    - 저장소에 넣은 뒤 `withImage`로 DB를 갱신한다. DB 갱신이 실패하면 올린 파일을 지운다.
  - `removeProductImage(productId, path)`
    - 같은 검사를 하고, `isOwnedImagePath`와 목록 안에 있는지까지 확인한다.
    - 그다음 DB에서 빼고 저장소에서 지운다.
  - `setCoverImage(productId, path)`: `asCover`
  - 서비스 키가 없으면 `"이미지 저장소가 설정되지 않았습니다."`
- Modify: `src/components/product-form.tsx` → 시안 B 구조
  - 섹션: ① 대표 정보(제품명, 일본어명, 브랜드, 카테고리, 용량, 한 줄 소개) ② 제품 이미지 ③ 핵심 기능 ④ 성분·효능 행 ⑤ 시험·인증 행 + 인증 칩 ⑥ 타겟(기존 `TargetFields`, 니즈) + 사용 환경 칩 ⑦ 브랜드 스토리(기존 `BrandStoryFields`)
  - `ProductUrlImport`, `NameJaField`는 그대로 쓴다.
  - 데스크톱(`lg:`)에서만 오른쪽에 항목 목록을 보여 주고, 항목마다 입력 여부 점을 찍는다.
  - 성분 행 힌트: "효능은 일본어 입력 권장 — 제안서·시트에 그대로 들어갑니다"
  - 기존 "주요 성분" textarea는 없앤다.
- Create: `src/components/product-form/` 하위 부품
  - `ingredient-rows.tsx`, `test-rows.tsx`, `chip-set.tsx`, `product-images.tsx`
  - 행 추가·삭제를 하고, 모바일에서는 행을 박스로 쌓는다(시안 B와 같음).
- **이미지 흐름**
  - **수정 화면** (`productId` 있음): 파일을 고르면 바로 `resizeToWebp`를 하고 `uploadProductImage`를 부른다. 삭제와 대표 지정은 즉시 server action으로 처리한다.
  - **신규 화면:** 고른 파일은 줄인 Blob으로 메모리에 대기시키고(최대 3장) 미리보기를 보여 준다.
    - 저장하면 `createProduct`가 `id`를 돌려준다.
    - 그 뒤 차례로 업로드하고 `router.push(`/market/${id}`)`로 이동한다.
    - 업로드가 하나라도 실패하면 `router.push(`/products/${id}/edit?images=failed`)`로 보낸다. 수정 화면은 이 쿼리를 보면 "이미지 일부를 올리지 못했습니다. 다시 올려 주세요." 안내를 띄운다.
  - Ruling: 스펙 8장의 "저장 후 업로드 vs 임시 경로"는 **저장 후 업로드**로 정한다. 임시 경로를 정리하는 작업이 필요 없기 때문이다.
- Modify: `src/app/(app)/products/[id]/edit/page.tsx`
  - `ProductForm`에 `images`(`publicImageUrl` 포함)와 `sheetUrl`을 넘긴다.
  - `SheetLinkPanel`을 추가한다. 버튼은 [시트 미리보기](새 탭), [링크 복사], [링크 새로 발급]이다.
  - 새로 발급할 때 `confirm("이전 링크는 더 이상 열리지 않습니다…")`를 띄우고 `regenerateSheetToken`을 부른다.
- Test: `src/lib/image-resize.test.ts` (`fitWithin`만)

- [ ] **Step 1: 실패하는 테스트**

```ts
it("fitWithin: 긴 변 1200, 비율 유지, 확대 안 함", () => {
  expect(fitWithin(4000, 3000)).toEqual({ w: 1200, h: 900 });
  expect(fitWithin(1000, 3000)).toEqual({ w: 400, h: 1200 });
  expect(fitWithin(800, 600)).toEqual({ w: 800, h: 600 });
});
```

- [ ] **Step 2: 실패 확인** → **Step 3: 구현**
  - 위 파일들을 만든다.
  - 구현 전에 server action 본문 크기 제한 문서(`serverActions.bodySizeLimit`, 기본 1MB)를 Next 16 문서에서 확인한다.
  - 1MB 이하 WebP라면 FormData 오버헤드까지 들어가는지 계산한다. 모자라면 `next.config`에 `bodySizeLimit: "2mb"`를 넣는다.
- [ ] **Step 4: 테스트, 타입 검사, lint**
  - `npx vitest run`, `npx tsc --noEmit`, `npx eslint src`가 PASS해야 한다.
- [ ] **Step 5: 커밋** `feat(product): 제품등록 B안 화면 + 이미지 업로드(브라우저 축소·Supabase Storage) + 시트 링크 관리`

### Task 7: DB 반영과 브라우저 검증

**Files:** 없음 (검증만, 결과 기록)

- [ ] **Step 1: 사용자 승인을 받고 운영 DB에 마이그레이션 반영 (STOP)**
  - 로컬 dev 서버도 Supabase DB를 쓴다. 그래서 브라우저 검증 전에 운영 DB에 칼럼이 있어야 한다.
  - 칼럼 추가뿐이라 지금 운영 코드에는 영향이 없다. 그래도 사용자에게 알리고 승인을 받은 뒤 실행한다.
  - `npx prisma migrate status`로 대상과 대기 중 마이그레이션 1건을 확인한다. 그다음 `npx prisma migrate deploy`를 실행한다.
- [ ] **Step 2: 브라우저 확인** (Playwright, 사용자 :3000 서버, 데이터 이름은 `[TEST]`)
  - 로그인 자동화는 캡차 때문에 안 된다. 사용자에게 로그인을 부탁하거나, 로그인 후 쿠키로 확인한다.
  - 확인 흐름:
    1. 신규 등록: 이미지 2장, 성분 2행(그중 "10,000ppm"), 시험 1행, 인증, 환경을 넣는다. 저장 후 시장성 검증 화면으로 이동해야 한다.
    2. 수정 화면: 이미지 대표 바꾸기와 삭제, 시트 링크 복사
    3. 로그아웃 창에서 시트를 연다. 이미지, 표, 빈 항목 숨김을 보고, 390px와 다크 모드에서도 확인한다.
    4. 시장성 검증을 저장하면 JA 초안에 시트 줄이 나와야 한다.
    5. 링크를 새로 발급하면 옛 링크가 404여야 한다.
    6. `/sheet/abc`는 404
    7. 기존 제품 하나를 수정 화면으로 열어 성분 행이 미리 채워지는지 본다. 저장하지 않는다.
  - 콘솔 오류와 5xx가 0이어야 한다.
- [ ] **Step 3: 정리**
  - `[TEST]` 제품과 그 저장소 파일을 지운다. 제품 삭제 기능이 없으므로 DB에서 직접 지운다. 지우기 전에 대상 행을 보여 주고 확인을 받는다.
  - 남은 `[TEST]` 행이 0건인지 확인한다.
- [ ] **Step 4: 사용자에게 결과 보고.** main 병합과 배포는 승인 뒤에 한다(push = 운영 배포).

---

## 스펙과 다르게 정한 것 (Ruling)

- **`keyIngredients` 형식:** 스펙은 "성분명 함량"이지만 **성분명만** 쓴다. 키워드 판정이 쉼표에서 숫자를 자르기 때문이다. 함량은 성분 표에 그대로 남는다.
- **제품 삭제 시 파일 삭제:** 지금 앱에는 제품 삭제 기능이 없다. 그래서 이번에는 이미지를 지울 때 파일을 지우는 것만 만든다. 제품 삭제 기능을 만들 때 저장소 정리를 함께 넣는다.
- **번역 버튼:** 성분·효능과 시험 문구에 번역 버튼을 붙이지 않는다. 외부 API 비용 여부를 확인해야 해서 이번 범위에서 뺐고, 일본어 입력 권장 안내로 대신한다.
- **「試験・認証」:** 별도 섹션으로 둔다.
- **버킷:** 공개 읽기로 하고, 코드가 처음 업로드할 때 자동으로 만든다.
- **시트 링크 관리:** 제품 수정 화면에만 둔다.
