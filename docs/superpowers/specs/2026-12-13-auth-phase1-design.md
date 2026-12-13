# 1단계 설계: 로그인 · 판매자 회원가입 · 회사별 데이터 분리

작성일: 2026-12-13 · 상태: 검토 대기

## 1. 왜 하는가

나중에 유저 타입(판매자 / 구매자 / 관리자)별로 서로 다른 메뉴와 서비스를 주려면, 먼저 **"누가 로그인했고, 이 데이터는 어느 회사 것인가"**가 정해져 있어야 한다.

지금 앱에는 로그인이 없고, 모든 데이터(제품·바이어·제안·견적·발주)가 소유자 없이 한 곳에 있다. 1단계는 그 기반을 만든다.

- 해커톤 심사는 끝났지만 **데모 계정은 계속 동작**해야 한다. 누구나 바로 둘러볼 수 있어야 한다.
- 정식 서비스 전이지만 **지인이 직접 가입해서 써 볼 수 있어야** 한다.

## 2. 목표 / 비목표 / 실패 조건

**목표**
- 판매자(제조사·브랜드사) 회원가입, 로그인, 로그아웃, 이메일 인증, 비밀번호 재설정
- **Google 계정으로 가입·로그인**(사용자 결정). 이에 필요한 개인정보처리방침·이용약관 페이지도 만든다.
- 회사(조직) 단위 데이터 분리: 로그인한 회사의 데이터만 보이고, 그 회사의 데이터만 수정할 수 있다.
- "데모로 둘러보기": 버튼 하나로 데모 회사에 들어간다. 지금 운영 데이터는 그대로 데모 회사 소유로 옮긴다. **데모는 보기 전용**이다(사용자 결정). 누가 들어와도 데모가 망가지지 않게 하기 위해서다.
- 초대 코드로 가입을 제한한다(지인 전용).
- 구매자·관리자를 나중에 붙일 수 있는 데이터 구조. 조직 타입 필드와 관리자 플래그를 미리 만든다.

**비목표 (이번에 하지 않음)**
- 구매자 가입과 구매자 메뉴(3단계), 관리자 화면(2단계)
- 한 회사에 여러 담당자 초대(구조는 허용하되 화면은 없음)
- 회사별 회신 메일함(IMAP)
- **Apple 로그인: 보류**(사용자 결정). Apple Developer Program 연 $99와 6개월마다 키를 교체하는 부담이 있다. 실제 요청이 있거나 iOS 앱을 만들 때 다시 검토한다.
- 결제, 가입 시 약관 동의 체크(약관 페이지는 만들되 동의 절차는 넣지 않는다)

**실패 조건 (동작해도 실패로 본다)**
- 한 회사가 다른 회사의 데이터를 볼 수 있거나 바꿀 수 있는 경로가 하나라도 있다. URL의 id를 바꿔 넣는 경우도 포함한다.
- 데모 계정이 깨지거나, 기존 운영 데이터가 사라진다.
- 유료 플랜이 필요해진다(아래 5장 비용 조건 참고).

## 3. 제약

- **Next 16.5.1 (cacheComponents)**
  - `middleware`는 `proxy.ts`로 바뀌었다.
  - 세션 읽기(`cookies()`)는 `<Suspense>` 안에서만 할 수 있다.
  - 근거: `node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md`, `app/api-reference/file-conventions/proxy.md`
- **Prisma 7 + Supabase Postgres**
  - 스키마 변경 마이그레이션은 로컬에서 생성한다.
  - 운영에는 `prisma migrate deploy`로만 반영한다(`DIRECT_URL`).
- **배포: Vercel Hobby.** 기존 Vercel Cron(회신 확인, 하루 1회)은 유지한다.
- **외부 서비스는 모두 무료 범위 안에서만 쓴다.**

## 4. 접근 방식 (결정됨)

| 안 | 내용 | 장단점 |
|---|---|---|
| **A. Supabase Auth (선택)** | DB가 있는 Supabase의 로그인 기능을 사용. 회원 계정은 Supabase가 관리하고, 회사·소속은 Prisma 테이블에 둔다 | 가입·인증·재설정·세션이 기본 제공된다. 정식 서비스로 가도 교체할 필요가 없다. 메일 발송용 SMTP 연결이 필요하다 |
| B. Better Auth + Prisma | 회원 테이블까지 직접 관리 | 완전히 통제할 수 있지만, 메일 발송 코드와 관리할 테이블이 늘어난다 |
| C. 초대 코드 + 비밀번호만 | 메일 없이 가입 | 가장 빠르지만 비밀번호 재설정이 없고 이메일 진위를 확인할 수 없다 |

메일 발송은 **Resend를 Supabase Auth의 Custom SMTP로 연결**한다. 발신 주소가 회사 도메인으로 표시되도록 하기 위해서다.

## 5. 비용 (2026-12 확인)

| 서비스 | 무료 범위 | 이번 사용량 |
|---|---|---|
| Supabase Auth | 월 활성 사용자 50,000명 | 지인 수십 명 이하 |
| Resend | 하루 100통 · 월 3,000통 · 도메인 3개 | 가입 인증과 재설정 메일 수십 통 |
| Google OAuth (Google Cloud) | 무료. 이메일·프로필 범위만 쓰면 보통 심사가 필요 없다. 로고·앱 이름 표시는 브랜드 인증(며칠, 무료) | 지인 테스트 |
| 신규 npm 패키지(`@supabase/ssr`, `@supabase/supabase-js`) | 무료(오픈소스) | — |

**무료 유지 조건**
- Resend에서 발신 도메인을 인증해야 한다. 기존 회사 도메인의 하위 도메인에 DNS 레코드를 추가하며, 비용은 없다.
- Supabase 무료 플랜은 7일 동안 사용이 없으면 프로젝트가 일시정지된다. 이는 기존과 같은 조건이다.
- Supabase의 Pro 플랜, Resend의 유료 플랜, Vercel 유료 기능은 **사용자 승인 없이 켜지 않는다**.

## 6. 설계

### 6.1 데이터 모델 (Prisma)

```prisma
enum OrgType   { SELLER BUYER }
enum SellerKind { MANUFACTURER BRAND }                       // 제조사 / 브랜드사
enum BuyerKind  { WHOLESALER RETAIL_OFFLINE RETAIL_ONLINE IMPORTER OTHER } // 3단계에서 사용
enum MemberRole { OWNER MEMBER }

model Organization {
  id         String      @id @default(cuid())
  name       String
  type       OrgType
  sellerKind SellerKind?
  buyerKind  BuyerKind?
  isDemo     Boolean     @default(false)
  createdAt  DateTime    @default(now())
  members    Membership[]
  products   Product[]
  buyers     Buyer[]
  segments   BuyerSegment[]
}

/// Supabase Auth 사용자와 1:1 (id = auth.users.id, uuid 문자열)
model AppUser {
  id        String       @id
  email     String       @unique
  name      String?
  isAdmin   Boolean      @default(false)   // 플랫폼 관리자. 가입 화면에서는 지정 불가
  createdAt DateTime     @default(now())
  memberships Membership[]
}

model Membership {
  userId         String
  organizationId String
  role           MemberRole @default(OWNER)
  user           AppUser      @relation(fields: [userId], references: [id], onDelete: Cascade)
  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  @@id([userId, organizationId])
}
```

**소유 루트 3곳에 `organizationId`를 추가한다** (필수, 회사 삭제 시 함께 삭제).
- `Product`
- `Buyer`
- `BuyerSegment`

나머지 테이블은 기존 연결을 따라 회사가 정해지므로 컬럼을 추가하지 않는다.
- 평가, 키워드, 초안, 점검: 제품을 따라간다.
- 제안 기록, 견적, 발주, 입금: 바이어를 따라간다.

**중복 금지 기준을 회사 안으로 좁힌다.**
- `BuyerSegment.name @unique` → `@@unique([organizationId, name])`
- `Buyer.companyName @unique` → `@@unique([organizationId, companyName])`

**제안 기록(OutreachLog)의 무결성.** 제안 기록은 바이어와 평가(제품)를 함께 가리키므로, 두 쪽이 같은 회사여야 한다. 이 검사는 DB 제약이 아니라 저장 액션에서 한다(6.4).

### 6.2 마이그레이션 (기존 데이터 보존)

한 개의 마이그레이션으로 처리한다. 로컬에서 생성한 뒤 SQL을 직접 보완한다.

1. `Organization`, `AppUser`, `Membership` 테이블을 만든다.
2. 고정 id `org_demo`로 데모 회사 행을 INSERT한다: `"데모 판매자"`, SELLER, BRAND, `isDemo=true`.
3. 세 테이블에 `organizationId`를 **기본값 `'org_demo'`**로 추가한다. 기존 행은 모두 데모 회사 소유가 된다.
4. 유니크 제약을 교체한다(6.1).
5. 기본값은 이 마이그레이션에서 **유지한다**.
   - 이유: 운영 DB에 마이그레이션을 먼저 적용하고 새 코드가 배포되기까지 수십 초 동안, 옛 코드가 `organizationId` 없이 저장해도 실패하지 않게 하기 위해서다.
   - 새 코드는 항상 명시적으로 값을 넣는다. 기본값 제거는 다음 마이그레이션에서 한다(구현 계획의 마지막 작업).

적용 전에 운영 DB의 행 수를 기록하고, 적용 후 같은지 확인한다.

### 6.3 인증 흐름 (Supabase Auth + `@supabase/ssr`)

**환경변수 (Vercel과 `.env` 모두)**
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase의 공개 키)
- `SIGNUP_INVITE_CODE`: 가입 초대 코드
- `DEMO_EMAIL`, `DEMO_PASSWORD`: 데모 계정. 서버에서만 사용한다.
- service role 키는 **쓰지 않는다**. 필요해지면 그때 별도로 결정한다.

**화면**
| 경로 | 내용 |
|---|---|
| `/login` | [Google로 계속하기], 이메일·비밀번호 로그인, [데모로 둘러보기], 가입·비밀번호 찾기 링크 |
| `/signup` | 이메일, 비밀번호, 이름, 회사명, 판매자 유형(제조사/브랜드사), 초대 코드 |
| `/signup/check-email` | "인증 메일을 보냈습니다" 안내 |
| `/auth/confirm` (route handler) | 메일 링크의 `token_hash`를 `verifyOtp`로 확인 → 세션 생성 → 회사 연결 → `/` |
| `/forgot-password` → `/reset-password` | 재설정 메일 발송 → 새 비밀번호 입력 |
| `/auth/callback` (route handler) | Google 로그인 후 돌아오는 곳: `exchangeCodeForSession` → `ensureMembership` → `/` 또는 `/onboarding` |
| `/privacy`, `/terms` | 개인정보처리방침, 이용약관 (공개 페이지, 정적). Google 동의 화면에 링크로 등록한다 |
| `/onboarding` | 로그인은 됐지만 소속 회사가 없는 경우: 회사명, 유형, 초대 코드 입력 |

**가입 처리 (server action)**
1. 입력값을 검증하고, 초대 코드가 `SIGNUP_INVITE_CODE`와 같은지 확인한다.
2. `supabase.auth.signUp({ email, password, options: { data: { name, companyName, sellerKind, inviteCode }, emailRedirectTo: …/auth/confirm } })`를 호출한다.
3. `/signup/check-email`로 이동한다.

**회사 연결 `ensureMembership(user)`**
- 호출 시점: `/auth/confirm` 처리와 로그인 직후.
- 동작:
  - `AppUser`가 없으면 만든다.
  - 소속이 없으면 회사를 만들되, 메타데이터의 초대 코드를 **다시 검사**한 다음에만 `Organization`과 `Membership(OWNER)`을 만든다.
  - 메타데이터가 없거나 코드가 틀리면 `/onboarding`으로 보낸다.
- 이유: 공개 키로 Supabase API를 직접 호출하면 우리 가입 화면을 거치지 않고도 계정을 만들 수 있다. 그런 계정은 초대 코드 없이는 회사가 없으므로 데이터에 접근할 수 없다.

**Google 로그인**
- `/login`과 `/signup`의 [Google로 계속하기] 버튼은 `signInWithOAuth({ provider: "google", options: { redirectTo: …/auth/callback?next=… } })`를 호출한다.
- Google로 처음 들어온 사람은 회사 메타데이터가 없으므로 `/onboarding`에서 회사명, 판매자 유형, 초대 코드를 입력해야 회사가 만들어진다.
- 같은 이메일로 이메일 가입과 Google 로그인을 모두 하면 Supabase의 자동 계정 연결(인증된 이메일 기준)에 맡긴다. 구현할 때 실제 동작을 확인하고 결과를 기록한다.

**세션 유지: `src/proxy.ts`**
- `@supabase/ssr` 표준 방식으로 세션 쿠키를 갱신한다.
- 비로그인 요청은 `/login?next=…`로 보낸다.
- 공개 경로: `/login`, `/signup*`, `/auth/*`, `/privacy`, `/terms`, `/forgot-password`, `/reset-password`, `/api/cron/*`, 정적 파일, `icon`·`apple-icon`
- proxy의 검사는 빠른 1차 검사일 뿐이고, 실제 권한 검사는 6.4에서 한다.

**데모 로그인**
- [데모로 둘러보기]를 누르면 server action이 `DEMO_EMAIL`/`DEMO_PASSWORD`로 `signInWithPassword`를 호출하고 `/`로 이동한다.
- 데모 사용자는 Supabase 대시보드에서 "Auto Confirm"으로 한 번 만든다. `org_demo`에 연결하는 Membership은 시드 스크립트로 만든다.
- **보기 전용 (사용자 결정)**
  - `requireOrg()`에 쓰기 옵션을 둔다. 모든 저장·수정·삭제 server action은 `requireOrg({ write: true })`를 호출하고, `isDemo`이면 "데모 계정은 보기 전용입니다" 오류를 돌려준다.
  - 화면에서는 데모일 때 저장 버튼, [+ 제품등록] 같은 생성 버튼, 인라인 수정 select를 비활성화하고 "가입하면 직접 입력할 수 있어요"라고 안내한다.
  - 버튼을 숨기는 것은 편의일 뿐이고, 실제로 막는 것은 서버 쪽 검사다.
  - 조회 전용 server action(번역 미리보기, URL 추출, Yahoo 조회 등 DB에 쓰지 않는 것)은 데모에서도 허용한다.
- 데모 회사 화면 상단에 "데모 계정(보기 전용)입니다 · [가입하고 직접 써 보기]" 배너를 둔다.

**로그아웃과 계정 표시**
- 사이드바 하단 [접기] 위에 회사명, 이메일, [로그아웃]을 둔다.
- 아이콘만 보이는 상태에서는 사용자 아이콘에 툴팁으로 표시한다.
- 세션을 읽는 부분은 `<Suspense>` 안에 둔다(cacheComponents 규칙).

### 6.4 권한 검사 (데이터 접근 계층)

`src/lib/auth.ts`(server-only)
- `getSessionContext()`: `{ userId, email, orgId, orgName, isDemo, isAdmin }`을 돌려준다. 세션이나 소속이 없으면 `redirect`한다.
- `requireOrg()`: server action 전용이고, 같은 값을 돌려준다.

규칙:
1. **모든 조회 함수가 `orgId`를 인자로 받는다** (`src/lib/assessments.ts`, `src/lib/deals.ts`, `reply-sync.ts` 제외).
   - `where`에 루트 조건을 넣는다: `product: { organizationId }`, `buyer: { organizationId }` 등.
   - 상세 조회(`getAssessment(id)` 등)도 `findFirst({ where: { id, …org 조건 } })`로 바꾼다. 다른 회사의 id면 `null`이 되고 화면은 `notFound()`를 보여 준다.
2. **모든 server action의 첫 줄에서 `requireOrg()`를 호출한다** (`src/app/**/actions.ts` 11개 파일).
   - 수정·삭제 대상과 연결 대상(바이어, 평가, 부모 제안 기록, 세그먼트, 견적)이 모두 같은 회사 소유인지 확인한 뒤 처리한다.
   - 확인에 실패하면 "찾을 수 없습니다" 오류로 처리한다. 존재 여부를 노출하지 않기 위해서다.
   - 생성 시에는 `organizationId: orgId`를 명시한다.
3. 페이지는 기존처럼 `connection()`을 사용하는 동적 렌더를 유지하고, `<Suspense>` 안에서 `getSessionContext()`를 호출한다.
4. 회사 소유를 확인하는 순수 함수(예: `assertSameOrg(...)`)는 단위 테스트한다.

### 6.5 회신 자동 확인 (IMAP cron)

- 지금 메일함은 하나뿐이므로, 1단계에서는 `syncReplies()`가 **데모 회사(`org_demo`)의 제안 기록만** 대상으로 하게 조건을 추가한다.
- 다른 회사의 회신은 기존 수동 입력으로 처리한다. 회사별 메일함 연결은 이후 단계에서 다룬다.

### 6.6 Supabase · Resend 설정 (사용자 작업, 대시보드)

1. Resend 가입 → 발신 도메인(예: `mail.<회사도메인>`) 추가. DNS는 사용자가 직접 수정할 수 있음(확인됨) → 안내된 DNS 레코드 등록 → 인증 완료 → API 키 발급
2. Supabase → Authentication → SMTP: `smtp.resend.com`, 포트 465, 사용자 `resend`, 비밀번호는 Resend API 키, 발신자 `no-reply@mail.<회사도메인>`
3. Supabase → Authentication → URL Configuration
   - Site URL: `https://hackaton-guro.vercel.app`
   - Redirect URLs: 위 주소와 `http://localhost:3000`
4. 이메일 템플릿(가입 인증, 비밀번호 재설정)을 한국어로 바꾸고, 링크를 `/auth/confirm?token_hash=…&type=…` 형식으로 설정한다.
5. Google Cloud
   - 프로젝트를 만들고 OAuth 동의 화면을 설정한다(외부, 범위는 email·profile·openid, 개인정보처리방침과 약관 URL 입력).
   - OAuth 클라이언트 ID를 만든다(웹). 승인된 리디렉션 URI에 Supabase 콜백 URL `https://<project>.supabase.co/auth/v1/callback`을 넣는다.
   - 동의 화면을 "프로덕션"으로 게시한다. 테스트 상태로 두면 등록한 테스트 사용자 100명만 쓸 수 있다.
   - 발급받은 Client ID와 Secret을 Supabase → Authentication → Providers → Google에 입력한다.
6. 데모 사용자 생성(Auto Confirm) → `DEMO_EMAIL`/`DEMO_PASSWORD`를 Vercel 환경변수에 등록한다.

## 7. 배포 순서

1. 사용자: 6.6의 1~3번과 5번(Google) 완료, 환경변수 등록. Google 동의 화면에 넣을 `/privacy`, `/terms` URL은 배포 후에 열리지만 URL은 미리 등록해도 된다
2. 로컬: 의존성 추가 → 스키마·마이그레이션 생성 → 코드 작업 → 테스트 → 로컬 브라우저 확인
3. 운영
   - 행 수를 기록한다.
   - `migrate deploy`를 실행한다(기본값 덕분에 옛 코드도 계속 동작).
   - 데모 Membership 시드를 넣는다.
   - 코드를 push해 배포한다.
   - 행 수를 다시 비교한다.
4. 운영 검증(8장) → 기본값 제거 마이그레이션

## 8. 검증

- **단위 테스트:** 초대 코드 검사, 회사 소유 확인 함수, `ensureMembership` 분기(메타데이터 있음/없음/코드 틀림)
- **로컬·운영 브라우저 테스트(Playwright)**
  - 데모 로그인 → 기존 데이터가 그대로 보인다. 저장 버튼은 비활성이고, server action을 직접 호출해도 거부된다.
  - 테스트 계정 A·B를 각각 가입시킨다. 인증 메일은 사용자 메일함이나 Resend 로그에서 링크를 확인한다.
  - A가 만든 제품, 바이어, 견적의 URL을 B로 열면 `notFound`가 나온다.
  - B의 목록과 홈 집계에 A의 데이터가 나타나지 않는다.
  - B가 A의 바이어 id로 제안·견적 저장을 시도하면 거부된다.
  - 같은 바이어 회사명을 A와 B가 각각 등록할 수 있다.
  - 비로그인 상태로 모든 메뉴 경로에 접근하면 `/login`으로 이동한다. `/api/cron/check-replies`는 기존대로 CRON_SECRET으로만 접근된다.
  - Google 로그인: 처음 로그인하면 `/onboarding`으로 가고, 초대 코드가 틀리면 회사가 만들어지지 않는다. 코드가 맞으면 홈으로 간다. 브라우저 자동화로는 Google 로그인 화면을 통과하기 어려우므로, 이 항목은 사용자가 직접 확인하고 나머지 분기는 단위 테스트로 검증한다.
  - 비밀번호 재설정 흐름
  - 로그아웃
- 끝나면 테스트 계정, 테스트 회사, [TEST] 데이터를 목록으로 확인한 뒤 삭제한다.

## 9. 구현자가 정할 것 (사용자 결정 불필요)

- 세션 확인을 `auth.getUser()`(서버 왕복)로 할지 `getClaims()`(JWT 로컬 검증)로 할지. 설치될 `@supabase/ssr` 버전의 권장 방식을 따른다.
- 로그인·가입 화면의 세부 레이아웃. 기존 `Card`, `form-parts` 스타일을 재사용한다.
- 개인정보처리방침·이용약관 문안은 지인 테스트용 최소 내용으로 쓴다. 수집 항목(이메일, 이름, 회사명), 목적, 보관·삭제 요청 방법을 담는다. 정식 서비스 전에 사용자가 검토해야 한다.
- 비밀번호 최소 길이는 Supabase 기본값(6자) 대신 8자로 정한다(설계자 판단).
- 데모가 보기 전용이므로 데모 데이터 초기화 기능은 필요 없다.

## 변경 (2026-12-14): Google 중심 + Turnstile + 초대 코드 해제 스위치

- 로그인·가입 화면은 Google 버튼이 기본이고, 이메일 입력은 "이메일로 로그인/가입"을 눌러 펼친다.
- 봇 차단: Supabase Auth 의 CAPTCHA 보호(Cloudflare Turnstile, 무료)를 쓴다. 서버 액션에서만 검증하면 anon 키로 Supabase 가입 API 를 직접 불러 우회할 수 있으므로 Supabase 단에서 검증한다.
  토큰이 필요한 호출: 이메일 가입·로그인, 비밀번호 재설정 요청, 데모 로그인. Google OAuth 는 해당 없음.
  `NEXT_PUBLIC_TURNSTILE_SITE_KEY` 가 없으면 위젯을 그리지 않는다(이때 Supabase CAPTCHA 도 꺼 둔다).
- 토큰은 1회용이라, 데모 비밀번호 자가 복구는 "되돌린 뒤 다시 로그인"에서 "되돌린 뒤 버튼을 한 번 더 누르게 안내"로 바꾼다.
- 초대 코드는 지인 테스트 동안 유지한다(모르는 사람의 회사·데이터 생성, 무료 비공식 외부 호출의 IP 차단 위험, 임의 URL 가져오기 악용을 줄이기 위함).
  `SIGNUP_OPEN=true` 이면 초대 코드 입력칸을 숨기고 가입·온보딩·메일 인증 후 회사 생성의 검사를 모두 통과시킨다. 그 외 값이나 미설정이면 닫힌 상태다.
