import { Suspense } from "react";
import { connection } from "next/server";
import { BuyerForm } from "@/components/buyer-form";
import { DbNotice, LoadingText } from "@/components/ui";
import { listSegments } from "@/lib/assessments";
import { isDatabaseConfigured } from "@/lib/prisma";

export default function NewBuyerPage() {
  return (
    <>
      <h1 className="text-[26px] font-medium tracking-tight">바이어 등록</h1>
      <Suspense fallback={<LoadingText />}>
        <Loader />
      </Suspense>
    </>
  );
}

async function Loader() {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  return <BuyerForm id={null} segments={await listSegments()} />;
}
