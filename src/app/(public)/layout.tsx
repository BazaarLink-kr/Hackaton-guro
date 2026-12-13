import Link from "next/link";

/** 로그인 없이 보는 안내 문서 (개인정보처리방침 · 이용약관) */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-5 py-10">
      <Link href="/login" className="text-sm text-zinc-500 hover:underline">
        ← BazaarLink
      </Link>
      <article className="flex flex-col gap-4 text-sm leading-relaxed [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:mt-4 [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </article>
    </main>
  );
}
