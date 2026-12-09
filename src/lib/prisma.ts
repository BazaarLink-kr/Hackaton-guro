import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Vercel에서는 앱 트래픽에 풀링 URL을 우선 사용 (직접 연결은 동시 접속 수 제한이 낮음)
const connectionString = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL ?? "";

/** Postgres 연결 정보가 설정되어 있는지 여부. DB 미연결 상태에서 UI 분기용. */
export const isDatabaseConfigured = /^postgres(ql)?:\/\//.test(connectionString);

// 개발 모드 HMR / 서버리스 웜 인스턴스에서 PrismaClient가 중복 생성되지 않도록 전역에 캐싱
// (재생성 전 클래스의 인스턴스일 수 있어 최소 형태로 타이핑)
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient | { $disconnect(): Promise<void> };
};

function getClient(): PrismaClient {
  if (!isDatabaseConfigured) {
    throw new Error(
      "DATABASE_URL(Postgres)이 설정되지 않았습니다. 로컬은 .env, 배포 환경은 Vercel 환경변수를 확인하세요.",
    );
  }
  // `prisma generate`로 클라이언트가 재생성되면 HMR로 PrismaClient 클래스가 새로 로드된다.
  // 전역 캐시에 남은 이전 클래스의 인스턴스는 새 모델(예: outreachLog)을 모르므로 교체한다.
  const cached = globalForPrisma.prisma;
  if (!(cached instanceof PrismaClient)) {
    void cached?.$disconnect().catch(() => {});
    globalForPrisma.prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString }),
    });
  }
  return globalForPrisma.prisma as PrismaClient;
}

// 실제로 쿼리할 때 처음 생성 → DB 미연결이어도 import만으로는 에러가 나지 않음
export const prisma = new Proxy({} as PrismaClient, {
  get(_, prop) {
    const client = getClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
