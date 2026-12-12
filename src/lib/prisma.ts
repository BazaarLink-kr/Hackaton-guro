import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Vercel에서는 앱 트래픽에 풀링 URL을 우선 사용 (직접 연결은 동시 접속 수 제한이 낮음)
const connectionString = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL ?? "";

/** Postgres 연결 정보가 설정되어 있는지 여부. DB 미연결 상태에서 UI 분기용. */
export const isDatabaseConfigured = /^postgres(ql)?:\/\//.test(connectionString);

// 개발 모드 HMR / 서버리스 웜 인스턴스에서 PrismaClient가 중복 생성되지 않도록 전역에 캐싱.
// PrismaClient "클래스"별로 하나씩 둔다:
// - Next는 서버 코드를 레이어별(페이지 렌더 / 서버 액션 등)로 번들해 같은 프로세스에 PrismaClient 클래스가
//   여러 벌 로드될 수 있다. 전역 하나만 두고 instanceof로 교체하면 레이어끼리 서로의 클라이언트를
//   $disconnect해 진행 중인 쿼리가 끊긴다("Cannot use a pool after calling end on the pool").
// - `prisma generate` 후 HMR로 새 클래스가 로드되면 새 키라서 새 모델을 아는 클라이언트가 만들어진다.
const globalForPrisma = globalThis as unknown as {
  prismaByClass?: WeakMap<object, PrismaClient>;
};

function getClient(): PrismaClient {
  if (!isDatabaseConfigured) {
    throw new Error(
      "DATABASE_URL(Postgres)이 설정되지 않았습니다. 로컬은 .env, 배포 환경은 Vercel 환경변수를 확인하세요.",
    );
  }
  const clients = (globalForPrisma.prismaByClass ??= new WeakMap());
  let client = clients.get(PrismaClient);
  if (!client) {
    client = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
    clients.set(PrismaClient, client);
  }
  return client;
}

// 실제로 쿼리할 때 처음 생성 → DB 미연결이어도 import만으로는 에러가 나지 않음
export const prisma = new Proxy({} as PrismaClient, {
  get(_, prop) {
    const client = getClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
