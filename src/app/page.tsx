import { Suspense } from "react";
import { connection } from "next/server";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

// 이 프로젝트는 next.config.ts의 cacheComponents가 켜져 있습니다.
// - 정적인 부분(헤더)은 빌드 시 미리 렌더링되고,
// - DB 조회 부분은 <Suspense> 안에서 요청 시점에 스트리밍됩니다.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Hackathon Starter</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Next.js · TypeScript · Tailwind CSS · Prisma
        </p>
      </header>

      <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
        <UserList />
      </Suspense>
    </main>
  );
}

async function UserList() {
  // better-sqlite3 같은 동기 드라이버는 빌드 시 쿼리가 실행되어 버리므로
  // connection()으로 실제 요청이 들어올 때까지 대기시킵니다.
  await connection();

  if (!isDatabaseConfigured) {
    return (
      <section className="rounded-xl border border-dashed border-zinc-300 p-6 text-sm text-zinc-500 dark:border-zinc-700">
        데이터베이스가 아직 연결되지 않았습니다. <code>DATABASE_URL</code> 환경변수를 설정하면
        데이터가 표시됩니다.
      </section>
    );
  }

  const users = await prisma.user.findMany({
    include: { posts: { orderBy: { createdAt: "desc" } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Users ({users.length})</h2>
      {users.length === 0 ? (
        <p className="text-zinc-500">
          데이터가 없습니다.{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">npm run db:seed</code>{" "}
          를 실행해 보세요.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {users.map((user) => (
            <li
              key={user.id}
              className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <p className="font-medium">
                {user.name ?? "(no name)"}{" "}
                <span className="text-sm text-zinc-500">{user.email}</span>
              </p>
              <ul className="mt-2 list-disc pl-5 text-sm">
                {user.posts.map((post) => (
                  <li key={post.id}>
                    {post.title}
                    {!post.published && (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 text-xs text-amber-800">
                        draft
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
