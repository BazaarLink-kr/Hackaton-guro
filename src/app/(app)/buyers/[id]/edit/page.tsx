import { Suspense } from "react";
import { StageSteps } from "@/components/stage-steps";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BuyerForm } from "@/components/buyer-form";
import { DbNotice, LoadingText } from "@/components/ui";
import { getBuyer, listSegments } from "@/lib/assessments";
import { getSessionContext } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/prisma";

type Props = PageProps<"/buyers/[id]/edit">;

export default function EditBuyerPage({ params }: Props) {
  return (
    <>
      <StageSteps stage="buyer" current="register" />
      <h1 className="text-[28px] font-bold tracking-tight">바이어 수정</h1>
      <Suspense fallback={<LoadingText />}>
        <Loader params={params} />
      </Suspense>
    </>
  );
}

async function Loader({ params }: Pick<Props, "params">) {
  await connection();
  if (!isDatabaseConfigured) return <DbNotice />;
  const { orgId } = await getSessionContext();
  const { id } = await params;
  const [buyer, segments] = await Promise.all([getBuyer(orgId, id), listSegments(orgId)]);
  if (!buyer) notFound();
  return <BuyerForm id={buyer.id} segments={segments} initial={buyer} />;
}
