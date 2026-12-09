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

const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
