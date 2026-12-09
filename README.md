# Hackathon Starter

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Prisma 7 (PostgreSQL)

## 시작하기

```bash
npm install                              # postinstall에서 prisma generate 자동 실행
npx prisma dev -n hackaton-guro --detach # 로컬 Postgres 실행 (.env의 DATABASE_URL과 포트 일치)
npm run db:migrate                       # 마이그레이션 적용
npm run db:seed                          # 샘플 데이터
npm run dev                              # http://localhost:3000
```

> 로컬 Postgres 관리: `npx prisma dev ls` / `stop hackaton-guro` / `start hackaton-guro`
> 포트가 바뀌면 `.env`의 `DATABASE_URL`을 출력된 값으로 수정하세요.

## Vercel 배포

1. Vercel 프로젝트 → **Storage** → **Create Database** → **Prisma Postgres** 생성 후 이 프로젝트에 연결
   (`DATABASE_URL`, `DATABASE_URL_POOLED` 환경변수가 자동 등록됨)
2. 재배포 — 빌드 시 `vercel-build` 스크립트가 `prisma generate → prisma migrate deploy → next build` 실행
3. (선택) 운영 DB 시드: `vercel env pull` 후 `npm run db:seed` (`.env.local`이 `.env`보다 우선)

- 앱은 `DATABASE_URL_POOLED`(풀링)를 우선 사용하고, CLI(마이그레이션)는 `DATABASE_URL`(직접 연결)을 사용합니다.
- 다른 Postgres(Neon, Supabase 등)를 쓰려면 Vercel 환경변수에 `DATABASE_URL`만 넣으면 됩니다.

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` / `start` | 프로덕션 빌드 / 실행 |
| `npm run lint` / `typecheck` | ESLint / 타입 체크 |
| `npm run db:migrate` | 스키마 변경 → 마이그레이션 생성/적용 (`-- --name xxx`) |
| `npm run db:generate` | Prisma Client 재생성 (migrate 후 **직접 실행 필요**) |
| `npm run db:push` | 마이그레이션 없이 스키마를 DB에 바로 반영 (빠른 프로토타이핑) |
| `npm run db:seed` | `prisma/seed.ts` 실행 |
| `npm run db:studio` | DB GUI |
| `npm run db:reset` | DB 초기화 후 마이그레이션 + 시드 재적용 |

## 구조

```
prisma/
  schema.prisma      # 데이터 모델
  seed.ts            # 시드 데이터
  migrations/
prisma.config.ts     # Prisma 설정 (DB URL, seed 명령)
src/
  app/               # App Router 페이지
  lib/prisma.ts      # PrismaClient 싱글톤 — `import { prisma } from "@/lib/prisma"`
  generated/prisma/  # 생성된 Prisma Client (git 제외)
```

## 알아둘 점

- **Prisma 7**: `migrate dev`가 클라이언트를 자동 생성하지 않습니다. 스키마 변경 후 `npm run db:generate`.
- **Cache Components 활성화** (`next.config.ts`): `export const dynamic = "force-dynamic"` 사용 불가.
  DB 조회 컴포넌트는 `await connection()` 후 쿼리하고 `<Suspense>`로 감싸세요 (`src/app/page.tsx` 참고).
- **스키마 변경은 반드시 `npm run db:migrate`로 마이그레이션 파일을 만들어 커밋**하세요. 배포 시 `migrate deploy`가 이 파일들을 적용합니다 (`db:push`는 로컬 실험용).
