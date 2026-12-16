# 서비스 안내(랜딩) 페이지 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 비로그인 방문자에게 `/`에서 서비스 안내를 보여 준다. 판매자 초대 코드 요청과 바이어 연락처를 접수하고, 운영자가 접수함에서 관리하며 바이어를 판매자에 연결한다.

**Architecture:**
- proxy는 비로그인 `/` 요청을 공개 페이지 `/welcome`으로 rewrite한다.
- 접수 폼은 로그인 없이 쓰는 server action이고, 다음 순서로 검사한 뒤 저장한다: Turnstile 서버 검증 → honeypot → zod → 24시간 중복 검사.
- 접수 데이터는 회사에 속하지 않는 플랫폼 테이블 3개에 저장한다. 운영자 화면은 `AppUser.isAdmin`으로 막는다.

**Tech Stack:** Next 16.5 (App Router, Cache Components, `proxy.ts`), Prisma 7 + Postgres(Supabase), Supabase Auth, Cloudflare Turnstile, zod, vitest, Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-16-landing-page-design.md`

## Global Constraints

- 작업 위치와 환경
  - 새 worktree `../hackaton-guro-landing`에서 브랜치 `feat/landing`(main `8c18d91` 기준)으로 작업한다.
  - `.env.local`은 로컬 DB(`postgres://postgres:postgres@localhost:51214/template1?sslmode=disable`)와 메인 `.env`의 인증 키를 쓴다.
  - 그 위에 Turnstile 테스트 키를 넣는다: `NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA`, `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA`.
  - dev 서버는 :3100이다. 사용자 :3000(운영 DB)은 건드리지 않는다.
- 마이그레이션
  - 생성은 `DATABASE_URL=$LOCAL DIRECT_URL=$LOCAL npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script`로 한다.
  - 운영 적용은 배포 시 vercel-build가 한다. 직접 운영 DB에 적용하지 않는다.
- 문구 원칙: 사실만 쓴다. 근거 없는 숫자, 고객사, 후기, 수상 표현은 넣지 않는다. 과장과 감탄사도 피한다.
- 요금 문구(판매자 탭, 그대로 사용): `가입·기본 이용 무료` / `거래 성사 시 거래대금의 3% 성과수수료` / `물류·통관·성분분석 등은 실비 청구`
- 바이어 요금 문구: `バイヤー様のご利用は無料です`
- 동의 문구 버전: `CONSENT_VERSION = "2026-12-16"`
- 바이어 동의 문구(일본어, 그대로 사용)
  - 메일 수신: `BazaarLink および BazaarLink が紹介する韓国の販売者から、商品提案メールを受け取ることに同意します。`
  - 제공: `入力した情報を、BazaarLink が紹介する韓国の販売者へ提供することに同意します。`
- 판매자 동의 문구: `초대 코드 발급과 회신을 위해 입력한 정보를 수집·이용하는 데 동의합니다.`
- 신규 테이블 3개는 같은 마이그레이션에서 `ENABLE ROW LEVEL SECURITY`를 실행한다.
- 코드 스타일
  - 기존 코드 폭(약 140자)을 따른다. prettier는 실행하지 않는다.
  - 커밋 메시지 끝에는 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.
- 검증 명령: PowerShell에서 `C:\work\tradefin\hackaton-guro-landing`으로 이동한 뒤 `npx vitest run`, `npx tsc --noEmit`, `npx eslint src`를 실행한다.

## Review Focus

1. **같은 바이어가 폼을 연달아 두 번 제출**(더블클릭, 새로고침)하면 행은 1개만 생기고 두 번째도 성공 화면을 본다. 담당 Task 4의 `isRecentDuplicate`와 action 테스트.
2. **같은 접수를 같은 판매자에 두 번 연결**하면 바이어와 연결 기록이 늘지 않고 오류도 나지 않는다. 담당 Task 6의 `planConnection`.
3. **판매자에게 같은 회사명의 바이어가 이미 있으면** 새 바이어를 만들지 않고 기존 바이어에 연결한다. 판매자 쪽 바이어 회사명 중복 금지 규칙 때문이다. 담당 Task 6의 `planConnection`.
4. **비관리자가 운영자 action을 직접 호출**하면 거부되고 변경이 없다. 담당 Task 6의 `requireAdmin` 테스트와 브라우저 검증.
5. **로그인 상태로 `/`에 접근**하면 안내 페이지가 아니라 홈이 보인다. 쿼리가 붙은 `/?x=1`도 같다. 담당 Task 5의 `landingRewrite`.

---

### Task 1: 순수 도메인 — 폼 스키마, 라벨, 판정 함수

**Files:**
- Create: `src/lib/domain/leads.ts`
- Test: `src/lib/domain/leads.test.ts`
- Modify: `src/lib/domain/access.ts`: `landingRewrite` 추가
- Modify: `src/lib/domain/access.test.ts`

**Interfaces:**
- Produces (`leads.ts`)
  - `CONSENT_VERSION: "2026-12-16"`
  - `INVITE_STATUSES = ["NEW","INVITED","DECLINED"] as const`
  - `LEAD_STATUSES = ["NEW","CONNECTED","CLOSED"] as const`
  - `CHANNEL_LABEL_JA: Record<ChannelType,string>`
    - `WHOLESALER: "卸売"`
    - `DISTRIBUTOR_TRADER: "輸入商社・専門商社"`
    - `RETAIL_VARIETY_DRUG: "バラエティショップ・ドラッグストア"`
    - `EC_PLATFORM: "EC"`
    - `OTHER: "その他"`
  - `inviteRequestSchema`
    - companyName ≤100, contactName ≤50, email, phone? ≤30, sellerKind ∈ SELLER_KINDS, message? ≤1000, consent === "on"
    - 출력에서 consent를 제거하고 빈 선택값은 `null`로 바꾼다.
  - `buyerLeadSchema`
    - companyName ≤200, contactName ≤100, email, phone? ≤30, channelType ∈ CHANNEL_TYPES
    - categories: 길이 1 이상, 각 값은 `CATEGORY_OPTIONS`의 value
    - conditionNote? ≤1000, consentMail === "on", consentShare === "on"
  - `isRecentDuplicate(lastCreatedAt: Date | null, now: Date, hours = 24): boolean`
  - `type InviteRequestInput = z.output<typeof inviteRequestSchema>`, `type BuyerLeadInput = z.output<typeof buyerLeadSchema>`
- Produces (`access.ts`): `landingRewrite(path: string, signedIn: boolean): boolean`. 비로그인이고 path가 정확히 `/`일 때만 true다.

- [ ] **Step 1: 실패하는 테스트를 작성한다** (`leads.test.ts`, `access.test.ts`)

```ts
describe("inviteRequestSchema", () => {
  const ok = { companyName: " A사 ", contactName: "홍길동", email: "a@b.co", sellerKind: "BRAND", consent: "on" };
  it("trims and nulls empty optionals", () => {
    expect(inviteRequestSchema.parse({ ...ok, phone: "", message: "" })).toEqual({
      companyName: "A사", contactName: "홍길동", email: "a@b.co", phone: null, sellerKind: "BRAND", message: null,
    });
  });
  it("requires consent, valid email, known seller kind", () => {
    expect(inviteRequestSchema.safeParse({ ...ok, consent: undefined }).success).toBe(false);
    expect(inviteRequestSchema.safeParse({ ...ok, email: "x" }).success).toBe(false);
    expect(inviteRequestSchema.safeParse({ ...ok, sellerKind: "BUYER" }).success).toBe(false);
  });
});
describe("buyerLeadSchema", () => {
  const ok = { companyName: "東京商事", contactName: "山田", email: "y@t.jp", channelType: "WHOLESALER",
    categories: ["skincare"], consentMail: "on", consentShare: "on" };
  it("accepts a valid lead", () => expect(buyerLeadSchema.safeParse(ok).success).toBe(true));
  it("rejects empty or unknown categories and missing either consent", () => {
    expect(buyerLeadSchema.safeParse({ ...ok, categories: [] }).success).toBe(false);
    expect(buyerLeadSchema.safeParse({ ...ok, categories: ["food"] }).success).toBe(false);
    expect(buyerLeadSchema.safeParse({ ...ok, consentShare: undefined }).success).toBe(false);
    expect(buyerLeadSchema.safeParse({ ...ok, consentMail: undefined }).success).toBe(false);
  });
});
describe("isRecentDuplicate", () => {
  const now = new Date("2026-12-16T12:00:00Z");
  it("is a duplicate within 24h only", () => {
    expect(isRecentDuplicate(new Date("2026-12-16T00:00:00Z"), now)).toBe(true);
    expect(isRecentDuplicate(new Date("2026-12-15T11:59:00Z"), now)).toBe(false);
    expect(isRecentDuplicate(null, now)).toBe(false);
  });
});
describe("landingRewrite", () => {
  it("serves the landing only to signed-out visitors of /", () => {
    expect(landingRewrite("/", false)).toBe(true);
    expect(landingRewrite("/", true)).toBe(false);
    expect(landingRewrite("/products", false)).toBe(false);
    expect(landingRewrite("/welcome", false)).toBe(false);
  });
});
```

- [ ] **Step 2: 실행해 실패를 확인한다.** `npx vitest run src/lib/domain/leads.test.ts src/lib/domain/access.test.ts` → 모듈이나 export가 없다는 오류로 FAIL해야 한다.
- [ ] **Step 3: 구현한다.** `CATEGORY_OPTIONS`(types.ts), `CHANNEL_TYPES`(outreach.ts), `SELLER_KINDS`(access.ts)를 import해 쓴다. 폼 값은 `FormData.getAll("categories")` 배열로 들어온다고 가정한다.
- [ ] **Step 4: 다시 실행해 통과를 확인한다.** 같은 명령으로 PASS, 전체 `npx vitest run`도 PASS여야 한다.
- [ ] **Step 5: 커밋한다.** `feat(landing): 접수 폼 스키마·바이어 업태 일본어 라벨·중복/랜딩 판정`

### Task 2: DB — 접수 테이블 3개 + RLS

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/20261216100000_landing_leads/migration.sql`

**Interfaces:**
- Produces: Prisma 모델 `InviteRequest`, `BuyerLead`, `BuyerLeadLink`와 enum `InviteStatus`(NEW, INVITED, DECLINED), `LeadStatus`(NEW, CONNECTED, CLOSED)
  - `InviteRequest`
    - 필드: `id cuid, companyName, contactName, email, phone?, sellerKind SellerKind, message?, consentAt DateTime, status InviteStatus @default(NEW), adminNote?, createdAt, updatedAt`
    - 인덱스: `@@index([email, createdAt])`, `@@index([status, createdAt])`
  - `BuyerLead`
    - 필드: `id, companyName, contactName, email, phone?, channelType ChannelType, categories String[], conditionNote?, consentMailAt DateTime, consentShareAt DateTime, consentVersion String, locale String @default("ja"), status LeadStatus @default(NEW), adminNote?, createdAt, updatedAt, links BuyerLeadLink[]`
    - 인덱스: InviteRequest와 같은 두 개
  - `BuyerLeadLink`
    - 필드: `leadId → BuyerLead (Cascade), organizationId → Organization (Cascade), buyerId → Buyer (Cascade), createdAt`
    - 키: `@@id([leadId, organizationId])`
    - Organization과 Buyer 모델에는 역관계 필드 `leadLinks BuyerLeadLink[]`를 추가한다.

- [ ] **Step 1: schema.prisma에 모델을 추가한다.**
- [ ] **Step 2: SQL을 생성한다.** Global Constraints의 migrate diff 명령으로 만들고, 결과 끝에 세 줄을 추가한다: `ALTER TABLE "InviteRequest" ENABLE ROW LEVEL SECURITY;`, `ALTER TABLE "BuyerLead" ENABLE ROW LEVEL SECURITY;`, `ALTER TABLE "BuyerLeadLink" ENABLE ROW LEVEL SECURITY;`
- [ ] **Step 3: 로컬에 적용한다.** `DATABASE_URL=$LOCAL DIRECT_URL=$LOCAL npx prisma migrate deploy` → "Applying migration `20261216100000_landing_leads`"가 나와야 한다. 이어서 `npx prisma generate`를 실행한다.
- [ ] **Step 4: 확인한다.**
  - migrate diff를 다시 실행 → "This is an empty migration."
  - pg로 `select relname, relrowsecurity from pg_class where relname in ('InviteRequest','BuyerLead','BuyerLeadLink')` → 3행 모두 true여야 한다.
  - `npx tsc --noEmit` → 0
- [ ] **Step 5: 커밋한다.** `feat(db): 초대 코드 요청·바이어 접수·연결 테이블 (RLS)`

### Task 3: Turnstile 서버 검증

**Files:**
- Create: `src/lib/turnstile-verify.ts`
- Test: `src/lib/turnstile-verify.test.ts`

**Interfaces:**
- Produces: `verifyTurnstile(token: string, opts?: { secret?: string; fetcher?: typeof fetch }): Promise<boolean>`
  - `opts.secret`가 없으면 `process.env.TURNSTILE_SECRET_KEY`를 쓴다. 기본 fetcher는 전역 `fetch`다.
  - `https://challenges.cloudflare.com/turnstile/v0/siteverify`에 `application/x-www-form-urlencoded`로 `secret`, `response`를 POST한다.
  - 응답 JSON의 `success === true`일 때만 true다.
  - secret이나 token이 비었거나, 네트워크 오류이거나, 응답이 JSON이 아니면 false를 돌려준다(실패 시 막는 방향, fail-closed).

- [ ] **Step 1: 실패하는 테스트를 작성한다.**

```ts
const fakeFetch = (body: unknown, ok = true) => (async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 })) as typeof fetch;
it("passes only when Cloudflare says success", async () => {
  expect(await verifyTurnstile("t", { secret: "s", fetcher: fakeFetch({ success: true }) })).toBe(true);
  expect(await verifyTurnstile("t", { secret: "s", fetcher: fakeFetch({ success: false }) })).toBe(false);
});
it("fails closed without secret, without token, or on network error", async () => {
  expect(await verifyTurnstile("t", { secret: "", fetcher: fakeFetch({ success: true }) })).toBe(false);
  expect(await verifyTurnstile("", { secret: "s", fetcher: fakeFetch({ success: true }) })).toBe(false);
  expect(await verifyTurnstile("t", { secret: "s", fetcher: (async () => { throw new Error("x"); }) as typeof fetch })).toBe(false);
});
```

- [ ] **Step 2: 실행해 FAIL을 확인한다.** `npx vitest run src/lib/turnstile-verify.test.ts`
- [ ] **Step 3: 구현한다.** 파일 첫 줄은 `import "server-only"`가 아니라 일반 모듈로 둔다. vitest에서 import할 수 있어야 하기 때문이다. 대신 이 파일은 server action에서만 import한다.
- [ ] **Step 4: 실행해 PASS를 확인한다.**
- [ ] **Step 5: 커밋한다.** `feat(landing): Turnstile 서버 검증(fail-closed)`

### Task 4: 공개 접수 server action

**Files:**
- Create: `src/app/(landing)/welcome/actions.ts`
- Create: `src/lib/leads-store.ts`: DB 접근(중복 조회, 저장). `import "server-only"`

**Interfaces:**
- Consumes: Task 1(`inviteRequestSchema`, `buyerLeadSchema`, `isRecentDuplicate`, `CONSENT_VERSION`), Task 2(모델), Task 3(`verifyTurnstile`)
- Produces
  - `type LeadFormState = { status: "idle" | "done" | "error"; errors: string[] }`
  - `submitInviteRequest(prev: LeadFormState, fd: FormData): Promise<LeadFormState>`
  - `submitBuyerLead(prev: LeadFormState, fd: FormData): Promise<LeadFormState>`
  - 폼 필드명: 스키마 키와 같고, 추가로 `captchaToken`과 honeypot `website`를 받는다. 바이어 폼의 categories는 같은 name으로 여러 번 들어온다.
- 처리 순서(두 action 공통)
  1. honeypot `website`가 채워져 있으면 저장하지 않고 `done`을 돌려준다.
  2. `verifyTurnstile` 실패 → error. 판매자는 `["보안 확인을 다시 해 주세요."]`, 바이어는 `["セキュリティ確認をもう一度お願いします。"]`
  3. zod 실패 → 첫 번째 issue 메시지들로 error를 돌려준다. 바이어 폼의 메시지는 일본어로 쓴다. 스키마에 locale별 메시지를 두지 않고, action에서 필드 이름을 일본어 라벨로 바꿔 `「会社名」を確認してください。` 형식으로 만든다.
  4. 같은 이메일의 가장 최근 `createdAt`을 조회해 `isRecentDuplicate`이면 저장하지 않고 `done`을 돌려준다.
  5. 저장한다.
     - 초대 요청: `consentAt = now`
     - 바이어: `consentMailAt = consentShareAt = now`, `consentVersion = CONSENT_VERSION`, `locale = "ja"`
  6. `done`을 돌려준다.
- 이메일은 소문자로 바꾼 뒤 trim해서 저장하고 비교한다.

- [ ] **Step 1: 테스트를 작성한다** (`src/lib/domain/leads.test.ts`에 추가). action 흐름 중 순수한 부분을 `leads.ts`의 `leadFieldErrorJa(path: string): string`으로 뽑아 테스트한다.

```ts
it("maps buyer field paths to Japanese messages", () => {
  expect(leadFieldErrorJa("companyName")).toBe("「会社名」を確認してください。");
  expect(leadFieldErrorJa("categories")).toBe("「関心カテゴリ」を1つ以上選んでください。");
  expect(leadFieldErrorJa("consentShare")).toBe("販売者への提供への同意が必要です。");
});
```

- [ ] **Step 2: 실행해 FAIL을 확인한다.**
- [ ] **Step 3: 구현한다.** `leadFieldErrorJa`, `leads-store.ts`(`lastInviteAt(email)`, `lastLeadAt(email)`, `saveInvite(input)`, `saveLead(input)`), actions.ts 순서로 만든다.
- [ ] **Step 4: 검증한다.** `npx vitest run`, `npx tsc --noEmit`, `npx eslint src` → 모두 0이어야 한다.
- [ ] **Step 5: 커밋한다.** `feat(landing): 초대 코드 요청·바이어 접수 server action (보안 확인·중복 무시)`

### Task 5: 안내 페이지와 라우팅

**Files:**
- Modify: `src/proxy.ts`: `/welcome`을 PUBLIC_PATHS에 추가하고, `landingRewrite`가 참이면 `NextResponse.rewrite(new URL("/welcome", request.url))`를 돌려준다. 이때 갱신된 쿠키를 응답에 복사한다.
- Create: `src/app/(landing)/welcome/page.tsx`, `src/app/(landing)/layout.tsx`
  - `(public)` 레이아웃은 문서용 좁은 칼럼이라 별도 그룹 `(landing)`을 쓴다. Task 4의 actions.ts와 같은 폴더다.
- Create: `src/components/landing/seller-section.tsx`, `buyer-section.tsx`, `invite-request-form.tsx`, `buyer-lead-form.tsx`, `audience-tabs.tsx`
- Modify: `src/app/(auth)/layout.tsx`: 로고 링크를 `/login`에서 `/`로 바꾼다.

**Interfaces:**
- Consumes: Task 4 actions와 `LeadFormState`, `Turnstile`/`useCaptcha`(`src/components/turnstile.tsx`), `CATEGORY_OPTIONS`(ja 라벨), `CHANNEL_LABEL_JA`, `SELLER_KIND_LABEL`
- 화면 동작(스펙 5-1)
  - `searchParams.for === "buyer"`이면 바이어 탭을 보여 주고 감싸는 요소에 `lang="ja"`를 붙인다. 그 외에는 판매자 탭이다.
  - 탭은 `<Link href="?for=buyer">`로 전환한다. 서버 렌더만 쓰고 클라이언트 상태는 두지 않는다.
  - 상단 오른쪽 버튼: 로그인 상태면 "홈으로"(`/`), 아니면 "로그인"이다. 세션을 읽는 부분은 `<Suspense>`로 감싼다.
  - 판매자 탭
    - 히어로
    - 4단계 카드: 1 제품(제품등록·시장성 검증·제안), 2 바이어, 3 수주·회수, 4 성과 검증. 각 카드에는 실제 기능을 1~2줄로 설명한다.
    - 이용 흐름
    - 요금(Global Constraints 문구)
    - 버튼 [데모로 둘러보기 → `/login`], [초대 코드 요청 → `#invite`]
    - 초대 요청 폼
    - "초대 코드가 있으면 회원가입 · 로그인"
  - 바이어 탭
    - 히어로, できること, 料金
    - 담당자 등록 폼
    - 準備中 카드: `バイヤー会員登録（準備中）— 会社情報・希望商品・取引条件を登録して管理できるようになります。`
  - 폼
    - `useActionState`를 쓴다. 성공하면 폼 대신 완료 문구를 보여 준다.
      - 판매자: `요청을 받았습니다. 확인 후 입력하신 이메일로 초대 코드를 보내 드립니다.`
      - 바이어: `ご登録ありがとうございます。BazaarLink より、ご入力のメールアドレスへご連絡いたします。`
    - honeypot: `<input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden>`
    - 제출 버튼은 Turnstile 토큰이 생길 때까지 비활성화한다(기존 auth-forms와 같다).
  - metadata
    - title: `BazaarLink — K-뷰티 일본 수출 AGENT`
    - description: 판매자 히어로 문장
- 디자인: 기존 토큰을 쓴다(`bg-panel`, zinc, violet 강조, 로고 `/logo.png`). 라이트/다크와 390px에 대응한다.

- [ ] **Step 1: proxy에 rewrite를 넣는다.** Task 1의 `landingRewrite` 테스트가 판정을 덮는다. rewrite 응답에도 세션 쿠키 복사가 필요하므로 `response.cookies.getAll()`을 새 응답에 옮긴다.
- [ ] **Step 2: 페이지와 컴포넌트를 구현한다.**
- [ ] **Step 3: 검증한다.** `npx tsc --noEmit`, `npx eslint src`, `npx vitest run` → 0이어야 한다.
- [ ] **Step 4: :3100 브라우저 확인(Playwright).** 스크린샷은 scratchpad `shots/landing-*.png`에 저장한다.
  - 비로그인 `/` → 응답 200이고 주소가 `/`이며 "3% 성과수수료" 문구가 보인다.
  - `/?for=buyer` → `lang="ja"` 영역에 등록 폼이 있다.
  - `/products` 비로그인 → `/login?next=%2Fproducts`
  - 두 폼 제출(테스트 키) → 완료 문구가 나오고 DB 행이 1개 생긴다. 같은 이메일로 다시 제출해도 1개다. honeypot을 채우면 0개 증가한다.
  - 라이트/다크, 390px, 콘솔 오류 0
- [ ] **Step 5: 커밋한다.** `feat(landing): 비로그인 첫 화면을 서비스 안내로 — 판매자/バイヤー 탭, 요금, 초대 코드 요청·바이어 등록 폼`

### Task 6: 운영자 접수함

**Files:**
- Create: `src/app/(app)/admin/inbox/page.tsx`, `src/app/(app)/admin/inbox/actions.ts`
- Create: `src/components/admin-inbox.tsx`: 상태·메모 편집, 연결 선택 UI (client)
- Modify: `src/lib/domain/leads.ts`: `planConnection` 추가
- Modify: `src/lib/auth.ts`: `requireAdmin` 추가
- Modify: `src/components/account-menu.tsx`, `account-box.tsx`: 관리자에게 "접수함" 링크를 표시한다.
- Test: `src/lib/domain/leads.test.ts`

**Interfaces:**
- Produces
  - `requireAdmin(): Promise<{ ok: true; ctx: SessionContext } | { ok: false; errors: string[] }>`
    - `getSessionContext()`를 호출해 `isAdmin`이 아니면 `{ ok:false, errors:[NOT_FOUND_MESSAGE] }`를 돌려준다.
    - 페이지는 `isAdmin`이 아니면 `notFound()`를 호출한다.
  - `planConnection(args: { alreadyLinked: boolean; existingBuyerId: string | null; consentShare: boolean })`
    - 반환 타입: `{ kind: "reject"; reason: string } | { kind: "noop" } | { kind: "link-existing"; buyerId: string } | { kind: "create" }`
    - 동의가 없으면 reject다. 사유는 `"판매자 제공 동의가 없는 접수입니다."`
    - 이미 연결돼 있으면 noop이다.
    - 같은 회사명의 기존 바이어가 있으면 link-existing이다.
    - 그 외에는 create다.
  - actions
    - `setInviteStatus(id, status)`, `setLeadStatus(id, status)`, `setAdminNote(kind: "invite" | "lead", id, note)`
    - `connectLead(leadId, organizationId)`
    - 모두 `Promise<ActionResult>`를 돌려주고, 첫 줄에서 `requireAdmin()`을 호출한다.
  - `connectLead` 처리(한 트랜잭션)
    1. lead와 판매자 회사를 조회한다. 회사는 `type: "SELLER"`이고 `isDemo: false`여야 한다.
    2. `planConnection` 결과에 따라 처리한다.
    3. create면 세그먼트를 upsert한다. 세그먼트 이름은 `"BazaarLink 소개"`이고, channelType은 lead.channelType, priority는 `"A"`다. 이어서 바이어를 만든다.
       - companyName = lead.companyName, contactName, email
       - notes = `BazaarLink 소개 바이어 · 관심: <카테고리 한국어 라벨들> · 조건: <conditionNote>`
       - source = `"BazaarLink 소개"`
    4. `BuyerLeadLink`를 만들고 lead.status를 `CONNECTED`로 바꾼다.
- 화면
  - 탭: 「초대 코드 요청 N」 「바이어 접수 N」. `?tab=leads`로 전환한다.
  - 상태 필터, 최신순 정렬
  - 각 행: 접수일, 회사, 담당자, 이메일(복사 버튼), 내용, 상태 select, 메모
  - 바이어 행에는 "판매자 선택 + [연결]"과 연결된 판매자 이름 목록을 표시한다.

- [ ] **Step 1: 실패하는 테스트를 작성한다.**

```ts
describe("planConnection", () => {
  it("rejects without share consent", () =>
    expect(planConnection({ alreadyLinked: false, existingBuyerId: null, consentShare: false })).toEqual({ kind: "reject", reason: "판매자 제공 동의가 없는 접수입니다." }));
  it("is a no-op when already linked to that seller", () =>
    expect(planConnection({ alreadyLinked: true, existingBuyerId: "b1", consentShare: true })).toEqual({ kind: "noop" }));
  it("links to the seller's existing buyer with the same company name", () =>
    expect(planConnection({ alreadyLinked: false, existingBuyerId: "b1", consentShare: true })).toEqual({ kind: "link-existing", buyerId: "b1" }));
  it("creates a buyer otherwise", () =>
    expect(planConnection({ alreadyLinked: false, existingBuyerId: null, consentShare: true })).toEqual({ kind: "create" }));
});
```

- [ ] **Step 2: 실행해 FAIL을 확인한다.**
- [ ] **Step 3: 구현한다.** 구현 순서는 `planConnection` → `requireAdmin` → actions → 페이지 → 계정 박스 링크다. 판매자 선택 목록은 `type SELLER`이고 `isDemo=false`인 회사만, 이름순으로 보여 준다.
- [ ] **Step 4: 검증한다.**
  - vitest, tsc, eslint → 0
  - :3100 브라우저: 로컬 DB에서 테스트 사용자를 `isAdmin=true`로 지정한 뒤 확인한다.
    - 접수함에 Task 5에서 만든 접수가 보인다.
    - 상태와 메모를 저장할 수 있다.
    - [연결]을 누르면 판매자 회사 바이어 목록에 「BazaarLink 소개」 세그먼트와 바이어가 생긴다.
    - 다시 [연결]을 누르면 변화가 없다(noop).
    - 비관리자 세션으로 `/admin/inbox`를 열면 404다. 비관리자가 action을 직접 제출하면 거부된다.
- [ ] **Step 5: 커밋한다.** `feat(admin): 운영자 접수함 — 초대 요청·바이어 접수 상태 관리, 판매자 연결`

### Task 7: 개인정보 문서

**Files:**
- Modify: `src/app/(public)/privacy/page.tsx`

- [ ] **Step 1: 한국어 방침을 수정한다.**
  - 수집 항목에 추가한다.
    - `초대 코드 요청: 회사명, 담당자 이름, 이메일, 연락처(선택), 판매자 유형, 문의 내용`
    - `바이어 등록: 회사명, 담당자 이름, 이메일, 전화번호(선택), 업태, 관심 카테고리, 희망 조건`
  - 이용 목적에 추가한다: `초대 코드 회신`, `바이어에게 한국 판매자의 상품 제안 메일 발송과 판매자 연결`
  - 보관: `접수 정보는 접수 후 1년 또는 삭제 요청 시까지 보관`
  - "5. 제3자 제공"을 바꾼다: `바이어 등록 시 제공에 동의한 경우에 한해, BazaarLink가 소개하는 한국 판매자에게 회사명·담당자 이름·이메일·전화번호·업태·관심 카테고리·희망 조건을 제공합니다. 그 외에는 법령에 따른 경우를 제외하고 제공하지 않습니다.`
- [ ] **Step 2: 일본어 절을 추가한다** (`<section lang="ja" id="ja">`, 제목 `個人情報の取り扱い（バイヤー様向け）`).
  - 내용: 取得項目、利用目的、第三者提供(BazaarLink が紹介する韓国の販売者)、保管期間(1年または削除のご依頼まで)、お問い合わせ
  - 바이어 폼의 동의 문구 옆 링크는 `/privacy#ja`로 건다.
- [ ] **Step 3: 상단 주석을 남긴다.** `테스트 운영 단계 최소 문안 — 정식 운영 전 법률 검토 필요`
- [ ] **Step 4: 검증한다.** tsc, eslint → 0. :3100에서 `/privacy#ja`가 표시되는지 확인한다.
- [ ] **Step 5: 커밋한다.** `docs(privacy): 접수 정보 수집·판매자 제공 조항, 일본어 안내 추가`

### Task 8: 마무리 검증

- [ ] **Step 1: 전체 검증을 실행한다.** `npx vitest run`, `npx tsc --noEmit`, `npx eslint src` → 모두 0이어야 한다.
- [ ] **Step 2: Review Focus 1~5를 브라우저와 DB로 다시 확인한다.** 결과를 ledger에 기록한다.
- [ ] **Step 3: 로컬 테스트 데이터를 정리한다.** 테스트 접수와 연결로 생긴 바이어·세그먼트를 지우고, Supabase 테스트 사용자도 삭제한다.
- [ ] **Step 4: 운영 반영 승인을 받는다(여기서 멈춤).** 사용자에게 아래를 알리고 승인을 받는다.
  - Vercel에 `TURNSTILE_SECRET_KEY`를 추가해야 한다(Production + Preview).
  - 관리자로 지정할 로그인 이메일이 필요하다.
  - push → 배포 → 마이그레이션 자동 실행 순서로 진행된다.
