import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Next.js와 동일하게 .env.local(vercel env pull 결과) → .env 순으로 로드
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // CLI(migrate/studio)는 직접(세션) 연결 사용 — Supabase pgbouncer(6543)에서는 마이그레이션 불가
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
