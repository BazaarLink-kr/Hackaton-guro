import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// 개발 모드 HMR / 서버리스 웜 인스턴스에서 PrismaClient가 중복 생성되지 않도록 전역에 캐싱
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  // Vercel에서는 앱 트래픽에 풀링 URL을 우선 사용 (직접 연결은 동시 접속 수 제한이 낮음)
  const connectionString = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL이 설정되지 않았습니다. 로컬은 .env.local, 배포 환경은 Vercel 환경변수를 확인하세요.",
    );
  }
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

globalForPrisma.prisma = prisma;
