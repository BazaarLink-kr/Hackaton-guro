import Image from "next/image";
import Link from "next/link";

/** 로그인·가입 화면: 사이드바 없이 가운데 카드 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/login" className="flex items-center justify-center gap-2.5">
          <Image src="/logo.png" alt="" width={36} height={36} priority className="size-9 rounded-full" />
          <span className="flex flex-col leading-tight">
            <span className="font-semibold tracking-tight">BazaarLink</span>
            <span className="text-[11px] tracking-tight text-zinc-500">K-뷰티 일본 수출 AGENT</span>
          </span>
        </Link>
        <div className="rounded-2xl border border-zinc-200 bg-panel p-6 shadow-sm dark:border-zinc-800">{children}</div>
        <p className="text-center text-xs text-zinc-500">
          <Link href="/privacy" className="hover:underline">개인정보처리방침</Link>
          {" · "}
          <Link href="/terms" className="hover:underline">이용약관</Link>
        </p>
      </div>
    </main>
  );
}
