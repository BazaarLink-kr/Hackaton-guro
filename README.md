# 해외영업 Agent — K-뷰티 일본 바이어 제안 (1단계 MVP)

수요 수치 입력 → 규칙 기반 수요 스코어(0~100) → 한/일 제안서 초안 생성 → 저장·수정·재조회.
기획: [.windsurf/spec.md](.windsurf/spec.md)

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS v4 · Prisma 7 · PostgreSQL (Supabase)

## 시작하기

```bash
npm install          # postinstall에서 prisma generate 자동 실행
# .env 에 DATABASE_URL / DIRECT_URL 설정 (.env.example 참고)
npx prisma migrate deploy
npm run db:seed      # 기본 세그먼트 + [예시] 데이터
npm run dev          # http://localhost:3000
```

### 환경변수

| 변수 | 용도 |
| --- | --- |
| `DATABASE_URL` | 앱 쿼리용. Supabase **transaction pooler (6543, `?pgbouncer=true`)** |
| `DIRECT_URL` | Prisma CLI(마이그레이션)용. Supabase **session pooler (5432)**. pgbouncer(6543)로는 마이그레이션 불가 |

로컬 `.env.local`이 있으면 `.env`보다 우선합니다.

## 화면

| 경로 | 기능 |
| --- | --- |
| `/` | 홈. [Summary] 탭: KPI(평가·평균 점수·발송·회신·신규 제안 필요), 최근 평가(수요 평가 숫자 클릭 → 팝업, SKU 클릭 → 스코어 드로어), 제안 상황 Summary(상태 인라인 변경·필터) / [기간별] 탭(`?tab=period`): 7D·30D·90D 일별 평가·제안 기록 차트, 상위 SKU |
| `/assessments/new` | 제품 수요 검증: 제품 페이지 URL 불러오기(규칙 기반·외부 API 없음: 구조화 데이터·메타에서 제품명/브랜드, 제품명 키워드로 카테고리, 성분·기능 사전으로 일본어 용어 변환, 근거 표시) + 키워드별 Yahoo! JAPAN 조회(웹 결과 수·쇼핑 상품 수 참고 지표, 스코어 미반영) + 입력 폼 + 실시간 점수 미리보기. `?productId=` 재평가, `?buyerId=` 바이어 대상 제안, `?parentId=` 신규 제안 |
| `/assessments/[id]` | 스코어 카드, 키워드 합산, 한/일 초안 편집·복사·버전 저장·재생성, 제안 기록 |
| `/follow-ups` | 신규 제안: 신규 제안 필요 목록, 다른 바이어에게 제안하기, SKU별 제안 이력 (`?productId=`) |
| `/buyers` | 바이어 리스트(표, 채널·우선순위 필터), 등록 `/buyers/new`·수정 `/buyers/[id]/edit`, 바이어 대상 제안 작성 |
| `/buyers/import` | 바이어 CSV 일괄 등록: 템플릿 다운로드, 행별 검증 미리보기, 기존 회사 건너뛰기/덮어쓰기 (최대 500행, UTF-8·CP949) |

제안 현황(`OutreachLog`)은 1단계에서 실제 발송 없이 **수동 기록**합니다: 발송 상태(초안 준비/발송 기록됨), 회신(미입력/미회신/회신 대기/회신 수신), 신규 제안(필요/완료/보류/보완 필요). 신규 제안을 저장하면 원 제안은 '완료'로 바뀌고 새 제안 기록이 체인으로 연결됩니다.

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` / `build` / `start` | 개발 / 빌드 / 실행 |
| `npm test` | 도메인 로직 단위 테스트 (vitest) |
| `npm run lint` / `typecheck` | ESLint / 타입 체크 |
| `npm run db:migrate` | 스키마 변경 → 마이그레이션 생성 (**개발 DB에서만**) |
| `npm run db:generate` | Prisma Client 재생성 (migrate 후 직접 실행 필요) |
| `npm run db:seed` | 세그먼트·예시 데이터 (여러 번 실행해도 안전) |
| `npm run db:studio` | DB GUI |

## 구조

```
prisma/
  schema.prisma            # Product, DemandAssessment, SearchKeyword, ProposalDraft, BuyerSegment, Buyer
  migrations/  seed.ts
src/
  lib/domain/              # 순수 함수 (테스트 대상)
    types.ts               #   입력 스키마(zod), 카테고리/키워드 유형
    keywords.ts            #   키워드별 검색량 합산
    scoring.ts             #   SCORING_CONFIG + scoreAssessment()  ← 가중치 조정은 여기
    outreach.ts            #   제안 상태 라벨, KPI 집계, 바이어 입력 스키마
    proposal-ko.ts / -ja.ts#   한/일 텍스트 템플릿
  lib/assessments.ts       # DB 조회 헬퍼 (server-only)
  lib/prisma.ts            # PrismaClient (DB 미연결 시 isDatabaseConfigured=false)
  app/*/actions.ts         # Server Actions: 평가 생성·초안 저장·재생성 / 제안 기록·상태 / 바이어 저장
  components/              # 폼, 스코어 카드, 초안 에디터
```

## 원칙 (spec §7)

- 수치를 지어내지 않음: 미입력 항목은 0점 + "보완 필요". 한국어 초안은 `[보완 필요: …]`, 일본어 초안은 해당 줄 생략.
- 일본어 초안에 한글이 남아 있으면 편집 화면에서 경고 (자유 입력란은 일본어 입력 권장).
- 초안 수정은 덮어쓰지 않고 새 버전으로 저장 → 이력 보존.

## 알아둘 점

- **Cache Components**: DB 조회 컴포넌트는 `await connection()` 후 쿼리하고 `<Suspense>`로 감쌉니다.
- **배포(Vercel)**: 환경변수 `DATABASE_URL`, `DIRECT_URL` 설정. 빌드 시 `migrate deploy` 자동 실행 (미설정 시 건너뜀).
- **스키마 변경**은 `npm run db:migrate`로 마이그레이션 파일을 만들어 커밋하세요.
