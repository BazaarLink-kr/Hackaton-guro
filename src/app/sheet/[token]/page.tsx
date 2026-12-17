import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProductSheet } from "@/components/sheet/product-sheet";
import { toSheetView } from "@/lib/domain/sheet-view";
import { getProductBySheetToken } from "@/lib/product-sheet";
import { isDatabaseConfigured } from "@/lib/prisma";

// 바이어에게 메일로 보내는 공개 제품 시트. 링크를 받은 사람만 보도록 검색엔진 색인은 막는다.
export const metadata: Metadata = {
  title: "製品シート",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/sheet/[token]">;

export default function SheetPage({ params }: Props) {
  return (
    <main lang="ja" className="mx-auto w-full max-w-3xl px-3 py-6 sm:px-6 sm:py-10">
      <Suspense fallback={<p className="py-20 text-center text-sm text-zinc-500">読み込み中…</p>}>
        <Sheet params={params} />
      </Suspense>
    </main>
  );
}

async function Sheet({ params }: Pick<Props, "params">) {
  await connection();
  if (!isDatabaseConfigured) notFound();
  const { token } = await params;
  const p = await getProductBySheetToken(token);
  if (!p) notFound();
  return <ProductSheet v={toSheetView(p, p.organization.name, process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")} />;
}
