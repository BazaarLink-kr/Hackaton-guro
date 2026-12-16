import { FileText, Mail, MessagesSquare, UserPlus } from "lucide-react";
import Link from "next/link";
import { Screen, btnPrimary, cardCls } from "@/components/landing/screen";
import type { DockItem } from "@/components/landing/section-dock";

export const BUYER_DOCK: DockItem[] = [
  { id: "intro", label: "ご紹介" },
  { id: "services", label: "できること" },
  { id: "pricing", label: "料金" },
  { id: "register", label: "ご登録" },
];

const CAN_DO = [
  {
    icon: Mail,
    title: "日本語のご提案を受け取る",
    desc: "韓国のメーカー・ブランドから、日本市場向けに整理した商品提案を日本語のメールでお届けします。",
  },
  {
    icon: FileText,
    title: "比較しやすい提案内容",
    desc: "製品・ターゲット概要、主な機能と成分、ブランドストーリーなどを同じ形式でまとめています。",
  },
  {
    icon: MessagesSquare,
    title: "見積・サンプルのご相談",
    desc: "気になる商品があれば、詳細資料・全成分表・サンプル・お取引条件のご相談へ進めます。",
  },
];

/** 바이어(일본 도소매·수입상)용 안내 — 일본어, 한 화면에 한 주제 */
export function BuyerSection() {
  return (
    <div lang="ja">
      <Screen
        id="intro"
        hero
        center
        eyebrow="日本の卸売・小売・輸入商社の皆さまへ"
        title={
          <>
            韓国コスメのご提案を、
            <br />
            日本語で受け取れます
          </>
        }
        desc="ご担当者様の情報とご関心のカテゴリをご登録いただくと、BazaarLink が条件に合う韓国の販売者をご紹介し、商品提案をお届けします。"
      >
        <Link href="/welcome/register" className={btnPrimary}>
          ご担当者を登録する
        </Link>
      </Screen>

      <Screen id="services" eyebrow="02 できること" title="ご提案の受け取りから、ご相談まで">
        <div className="grid gap-4 sm:grid-cols-3">
          {CAN_DO.map((c) => (
            <div key={c.title} className={cardCls}>
              <c.icon className="mb-3 size-6 text-violet-600" aria-hidden />
              <h3 className="text-lg font-semibold">{c.title}</h3>
              <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">{c.desc}</p>
            </div>
          ))}
        </div>
      </Screen>

      <Screen id="pricing" eyebrow="03 料金" title="バイヤー様のご利用は無料です" desc="ご登録・ご提案の受け取りに費用はかかりません。" />

      <Screen
        id="register"
        center
        eyebrow="04 ご登録"
        title="ご担当者を登録する"
        desc="ご登録内容は BazaarLink が確認し、条件に合う販売者をご紹介する際に使用します。"
      >
        <Link href="/welcome/register" className={btnPrimary}>
          ご担当者を登録する →
        </Link>
        <div className={`${cardCls} max-w-xl border-dashed text-left`}>
          <div className="flex items-center gap-2">
            <UserPlus className="size-5 text-zinc-500" aria-hidden />
            <h3 className="font-semibold">バイヤー会員登録（準備中）</h3>
          </div>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
            会社情報・希望商品・取引条件を登録して管理できるようになります。公開までは「ご担当者を登録する」からご登録ください。
          </p>
        </div>
      </Screen>
    </div>
  );
}
