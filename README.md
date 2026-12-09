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
| `/` | 최근 평가 목록 (점수·등급), 재평가 |
| `/assessments/new` | 입력 폼 + 실시간 점수 미리보기. `?productId=`로 기존 제품 재평가 |
| `/assessments/[id]` | 스코어 카드, 키워드 합산, 한/일 초안 편집·복사·버전 저장·재생성 |
| `/buyers` | 바이어 세그먼트·바이어 조회 |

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
    proposal-ko.ts / -ja.ts#   한/일 텍스트 템플릿
  lib/assessments.ts       # DB 조회 헬퍼 (server-only)
  lib/prisma.ts            # PrismaClient (DB 미연결 시 isDatabaseConfigured=false)
  app/assessments/actions.ts  # Server Actions: 생성 / 초안 저장 / 재생성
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
