import { config } from "dotenv";

// prisma 클라이언트가 env를 읽기 전에 로드되도록 먼저 실행한 뒤 동적 import
config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  try {
    await prisma.user.upsert({
      where: { email: "demo@example.com" },
      update: {},
      create: {
        email: "demo@example.com",
        name: "Demo User",
        posts: {
          create: [
            { title: "Hello Hackathon", content: "첫 번째 게시글", published: true },
            { title: "Draft idea", content: "아직 작성 중" },
          ],
        },
      },
    });
    console.log("🌱 Seed completed");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
