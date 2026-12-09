# Hackathon Starter

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Prisma 7 (SQLite)

## 시작하기

```bash
npm install            # postinstall에서 prisma generate 자동 실행
cp .env.example .env   # (최초 1회) DATABASE_URL 설정
npm run db:migrate     # 마이그레이션 적용 + dev.db 생성
npm run db:seed        # 샘플 데이터
npm run dev            # http://localhost:3000
```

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
- **PostgreSQL로 전환**: `schema.prisma`의 provider를 `postgresql`로, `@prisma/adapter-pg`를 설치해
  `src/lib/prisma.ts`의 어댑터를 교체한 뒤 `DATABASE_URL`을 변경하세요.
