// Postgres DIRECT_URL(또는 DATABASE_URL)이 있을 때만 `prisma migrate deploy` 실행.
// DB 미연결 상태에서도 Vercel 빌드가 실패하지 않도록 하기 위함.
import { spawnSync } from "node:child_process";
import { config } from "dotenv";

config({ path: [".env.local", ".env"], quiet: true });

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "";

if (!/^postgres(ql)?:\/\//.test(url)) {
  console.log("[migrate-deploy] Postgres DATABASE_URL 없음 → 마이그레이션 건너뜀");
  process.exit(0);
}

// Supabase transaction pooler(6543, pgbouncer)로는 migrate가 advisory lock에서 멈춰 빌드가 끝나지 않음 → 즉시 실패
if (!process.env.DIRECT_URL && /:6543\/|pgbouncer=true/.test(url)) {
  console.error(
    "[migrate-deploy] DIRECT_URL이 없어 DATABASE_URL(6543 transaction pooler)로 마이그레이션하려 합니다.\n" +
      "  Supabase에서는 멈춥니다. Vercel 환경 변수에 DIRECT_URL(같은 프로젝트의 session pooler, 포트 5432)을 추가하세요.",
  );
  process.exit(1);
}

const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  timeout: 3 * 60_000, // 연결이 멈춰도 빌드가 무한정 걸리지 않게
});
if (result.error?.code === "ETIMEDOUT") {
  console.error("[migrate-deploy] prisma migrate deploy가 3분 안에 끝나지 않아 중단했습니다. DB 연결(DIRECT_URL)을 확인하세요.");
  process.exit(1);
}
process.exit(result.status ?? 1);
