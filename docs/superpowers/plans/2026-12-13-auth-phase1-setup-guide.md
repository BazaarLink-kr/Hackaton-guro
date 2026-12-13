# 1단계 외부 서비스 설정 가이드 (Task 0)

순서대로 따라 하면 된다. 모두 **무료**이고, 결제수단 등록이나 유료 플랜이 필요하다는 화면이 나오면 진행하지 말고 먼저 알려 달라.
화면 메뉴 이름은 서비스 업데이트로 조금 다를 수 있다.

준비물: 회사 도메인의 DNS 관리 화면 접속 권한, Google 계정, Cloudflare 계정(무료, 없으면 가입), Supabase 대시보드 접속 권한, Vercel 대시보드 접속 권한

가입 방식: **Google 로그인이 기본**이고, 이메일 가입·로그인은 화면에서 "이메일로…"를 눌러 펼친다. 이메일 가입·로그인·비밀번호 재설정·데모 로그인에는 Cloudflare Turnstile 보안 확인(봇 차단)이 붙는다. 이메일 가입이 남아 있으므로 인증 메일용 Resend(1~4)는 그대로 필요하다.

---

## 1. Resend — 메일 발송 (약 15분 + DNS 반영 대기)

1. https://resend.com 가입 (Google 계정으로 가입 가능)
2. 왼쪽 **Domains → Add Domain**
   - Domain: `mail.<회사도메인>` (예: `mail.example.co.kr`). 회사 메일과 섞이지 않도록 하위 도메인을 쓴다.
   - Region: 가까운 곳(Tokyo 등) 선택
3. 화면에 나온 **DNS 레코드(보통 3~4개: MX 1개, TXT 2~3개)**를 도메인 DNS 관리 화면에 그대로 추가
   - 이름(Host)은 Resend가 보여 준 값을 그대로 복사한다. DNS 관리 화면이 도메인을 자동으로 붙이는 경우 `.<회사도메인>` 부분은 빼고 입력한다.
   - 기존 회사 메일(MX)과 이름이 다르므로 회사 메일 수신에는 영향이 없다.
4. Resend로 돌아와 **Verify DNS Records** → 상태가 **Verified**가 될 때까지 대기 (수 분~수 시간)
5. 왼쪽 **API Keys → Create API Key**
   - Name: `supabase-auth`, Permission: **Sending access**, Domain: 위 도메인
   - 생성된 키(`re_…`)를 복사해 둔다. **이 화면을 닫으면 다시 볼 수 없다.**

## 2. Supabase — 메일 발송을 Resend로 연결 (5분)

Supabase 대시보드에서 운영 프로젝트(서울, `ap-northeast-2`)를 연다.

1. **Authentication → Emails → SMTP Settings** → **Enable Custom SMTP** 켜기
   - Sender email: `no-reply@mail.<회사도메인>`
   - Sender name: `BazaarLink`
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: 1-5에서 복사한 Resend API 키
   - **Save**
2. **Authentication → Rate Limits**: 이메일 발송 한도가 시간당 30통 정도인지 확인만 한다(그대로 둔다).

## 3. Supabase — 사이트 주소 (2분)

**Authentication → URL Configuration**
- Site URL: `https://hackaton-guro.vercel.app`
- Redirect URLs → **Add URL**로 두 개 추가
  - `https://hackaton-guro.vercel.app/**`
  - `http://localhost:3000/**`

## 4. Supabase — 메일 문구 (10분)

**Authentication → Emails → Templates**. 두 템플릿의 Subject와 본문 HTML을 아래로 바꾸고 각각 **Save**한다.

**Confirm signup**
- Subject: `[BazaarLink] 이메일 인증을 완료해 주세요`
- Body:
```html
<h2>BazaarLink 가입을 환영합니다</h2>
<p>아래 버튼을 눌러 이메일 인증을 완료해 주세요.</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">이메일 인증하기</a></p>
<p>본인이 가입하지 않았다면 이 메일을 무시하세요.</p>
```

**Reset password**
- Subject: `[BazaarLink] 비밀번호 재설정`
- Body:
```html
<h2>비밀번호 재설정</h2>
<p>아래 버튼을 눌러 새 비밀번호를 설정해 주세요.</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">비밀번호 재설정하기</a></p>
<p>요청하지 않았다면 이 메일을 무시하세요.</p>
```

## 5. Google 로그인 (약 20분)

### 5-1. Supabase 콜백 주소 확인
Supabase **Authentication → Sign In / Providers → Google**을 열면 **Callback URL**(`https://<프로젝트>.supabase.co/auth/v1/callback`)이 보인다. 복사해 둔다(아직 저장하지 않는다).

### 5-2. Google Cloud 프로젝트와 동의 화면
1. https://console.cloud.google.com → 상단 프로젝트 선택 → **새 프로젝트** → 이름 `bazaarlink-auth` → 만들기
   - 결제 계정 연결을 요구하지 않는다. 요구하면 진행하지 말고 알려 달라.
2. 메뉴 **Google Auth Platform**(또는 "API 및 서비스 → OAuth 동의 화면") → **시작하기**
   - 앱 이름: `BazaarLink`
   - 사용자 지원 이메일: 본인 이메일
   - 대상(Audience): **외부(External)**
   - 연락처 이메일: 본인 이메일 → 동의 → 만들기
3. **브랜딩(Branding)**
   - 애플리케이션 홈페이지: `https://hackaton-guro.vercel.app`
   - 개인정보처리방침: `https://hackaton-guro.vercel.app/privacy`
   - 서비스 약관: `https://hackaton-guro.vercel.app/terms`
   - 승인된 도메인: `vercel.app`이 거부되면 비워 둔다
   - 두 페이지는 Task 7 배포 뒤에 열린다. 주소는 미리 넣어 두면 된다.
   - 로고는 넣지 않는다. 로고를 넣으면 Google 심사 대상이 된다.
4. **데이터 액세스(Data access)**: 범위 추가 → `.../auth/userinfo.email`, `.../auth/userinfo.profile`, `openid` 세 개만 선택 → 저장
5. **대상(Audience)** → **앱 게시(Publish app)** → 확인
   - 상태가 "프로덕션"이 되면 누구나 Google 로그인을 할 수 있다. 위 세 범위만 쓰면 심사 없이 바로 된다.
   - 게시하지 않으면 테스트 사용자로 등록한 사람만 로그인할 수 있다.

### 5-3. OAuth 클라이언트 만들기
1. **클라이언트(Clients) → 클라이언트 만들기**
   - 유형: **웹 애플리케이션**, 이름: `supabase`
   - 승인된 JavaScript 원본: `https://hackaton-guro.vercel.app`, `http://localhost:3000`
   - 승인된 리디렉션 URI: 5-1에서 복사한 Supabase Callback URL
   - 만들기
2. 나온 **클라이언트 ID**와 **클라이언트 보안 비밀번호(Client secret)**를 복사한다.

### 5-4. Supabase에 입력
Supabase **Authentication → Sign In / Providers → Google**
- Enable Sign in with Google: 켜기
- Client IDs: 클라이언트 ID
- Client Secret: 보안 비밀번호
- Save

## 6. Supabase — 데모 사용자 만들기 (2분)

**Authentication → Users → Add user → Create new user**
- Email: 데모용 주소. 실제로 받을 수 있는 주소일 필요는 없다(예: `demo@<회사도메인>`).
- Password: 16자 이상 무작위 문자열(비밀번호 관리자로 생성 권장)
- **Auto Confirm User** 체크 → Create

## 6-1. Cloudflare Turnstile — 보안 확인 위젯 만들기 (5분, 무료)

무료 플랜(위젯 20개까지, 요청 수 제한 없음)으로 충분하다. 결제수단을 묻는 화면이 나오면 멈추고 알려 달라.

1. https://dash.cloudflare.com 에 로그인(계정이 없으면 가입). 도메인을 Cloudflare로 옮길 필요는 없다.
2. 왼쪽 메뉴 **Turnstile** (또는 Application security → Turnstile) → **Add widget**
3. 입력
   - Widget name: `bazaarlink-auth`
   - Hostnames(한 줄에 하나, `https://`·포트·경로 없이): 운영 도메인(예: `bazaarlink.co.kr` — 하위 도메인 `www.` 등은 자동 포함), Vercel 기본 주소(`<프로젝트>.vercel.app`), `localhost`
     — 여기 없는 주소에서는 위젯이 실패한다. Cloudflare는 운영 위젯에 `localhost`를 두지 말라고 권하지만, 로컬과 운영이 같은 Supabase 프로젝트(= 같은 Secret Key 하나)를 쓰므로 위젯을 하나로 두고 `localhost`를 포함한다. 정식 서비스 전에 Supabase 프로젝트를 나누면 그때 뺀다. Vercel 미리보기 주소(`…-git-…vercel.app`)는 매번 바뀌므로 미리보기에서는 보안 확인이 실패하는 것이 정상이다.
   - Widget Mode: **Managed** (대부분 클릭 없이 통과, 의심스러울 때만 체크박스)
   - Pre-clearance: **No**
4. Create → 화면에 나오는 **Site Key**와 **Secret Key**를 복사해 둔다.

## 6-2. Supabase — CAPTCHA 켜기 (2분)

**7번(환경변수)을 로컬·Vercel 모두 넣은 뒤에** 켠다. 켜는 순간부터 이메일 가입·로그인·재설정·데모 로그인이 보안 확인 토큰 없이는 거절되기 때문이다(Google 로그인은 영향 없음).

**Authentication → Attack Protection**(또는 Auth → Bot and Abuse Protection)
- **Enable CAPTCHA protection** 켜기
- Provider: **Turnstile by Cloudflare**
- Secret key: 6-1의 **Secret Key**
- Save

## 7. 환경변수 등록

### 7-1. 값 모으기
| 이름 | 값을 얻는 곳 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase **Project Settings → API**(또는 Data API)의 Project URL (`https://<프로젝트>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase **Project Settings → API Keys**의 **publishable key**(`sb_publishable_…`). 없으면 Legacy 탭의 `anon` `public` 키. **`service_role`/secret 키는 넣지 않는다.** |
| `SIGNUP_INVITE_CODE` | 직접 정한다. 지인에게 알려 줄 가입 코드(예: 영문·숫자 8자 이상) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | 6-1의 **Site Key**(화면에 노출되는 공개 키). Secret Key는 앱에 넣지 않고 Supabase(6-2)에만 넣는다. |
| `DEMO_EMAIL` | 6에서 만든 데모 이메일 |
| `DEMO_PASSWORD` | 6에서 만든 데모 비밀번호 |
| `SIGNUP_OPEN` (나중에) | **지금은 넣지 않는다.** 나중에 초대 코드 없이 누구나 가입하게 하려면 `true`로 넣고 재배포한다. 그 외 값이거나 없으면 초대 코드가 필요하다. |
| `SUPABASE_SERVICE_ROLE_KEY` (선택, 권장) | Supabase **Project Settings → API Keys**의 **secret key**(`sb_secret_…`, 없으면 Legacy 탭의 `service_role`). 데모 방문자가 데모 비밀번호를 바꿔 버렸을 때 데모 로그인이 스스로 복구하는 데만 쓴다. **서버에서만 읽히며 `NEXT_PUBLIC_` 을 붙이지 않는다.** 비워 두면 복구 기능만 꺼진다. |

### 7-2. 로컬 `.env`에 추가
프로젝트 폴더의 `.env` 맨 아래에 여섯 줄(+ 선택 1줄)을 추가한다(기존 `DATABASE_URL`, `DIRECT_URL`은 그대로 둔다).
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_xxxx
SIGNUP_INVITE_CODE=정한코드
NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAA...
DEMO_EMAIL=demo@...
DEMO_PASSWORD=...
SUPABASE_SERVICE_ROLE_KEY=sb_secret_xxxx   # 선택
```
`.env`는 git에 올라가지 않는다(`.gitignore` 처리됨). 추가한 뒤 dev 서버(`npm run dev`)를 한 번 재시작한다.

### 7-3. Vercel에 추가
Vercel 대시보드 → `hackaton-guro` 프로젝트 → **Settings → Environment Variables**
- 여섯 개(+ 선택한 경우 `SUPABASE_SERVICE_ROLE_KEY`)를 각각 추가하고, Environments는 **Production**과 **Preview**를 체크한다.
- 저장만 하면 된다. 재배포는 Task 7에서 코드와 함께 한다.
- 이제 6-2(Supabase CAPTCHA 켜기)를 진행한다.

## 8. Supabase — Data API 노출 확인 (2분, 무료)

앱은 Supabase의 자동 REST API(Data API)를 쓰지 않는다. 이번 배포에 들어가는 마이그레이션이 모든 테이블에 RLS(행 보안)를 켜서 anon 키로는 데이터를 읽을 수 없게 막는다.
더 확실하게 하려면 **Project Settings → Data API**에서 **Enable Data API**를 끄면 된다(끄더라도 로그인/Auth 기능에는 영향 없음). 켜 둔 채로 두어도 RLS가 막는다. 배포 후 Task 7에서 anon 키로 조회해 빈 결과가 나오는지 확인한다.

---

## 끝나면

"Task 0 완료"라고 알려 주면, 값은 출력하지 않고 `.env`에 여섯 개 이름이 있는지만 확인한 뒤 로그인 기능 검증을 진행한다.
막히는 화면이 있으면 그 화면의 스크린샷이나 문구를 보내 주면 된다.
