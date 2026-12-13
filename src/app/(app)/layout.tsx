import { Suspense } from "react";
import { AccountMenu } from "@/components/account-menu";
import { AppShell } from "@/components/app-shell";
import { DemoBanner } from "@/components/demo-banner";

/** 로그인 후 앱 화면: 좌측 사이드바 + 메인 패널 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      account={
        <Suspense fallback={null}>
          <AccountMenu />
        </Suspense>
      }
    >
      <main className="flex w-full flex-col gap-6 px-5 py-8 md:px-8">
        <Suspense fallback={null}>
          <DemoBanner />
        </Suspense>
        {children}
      </main>
    </AppShell>
  );
}
