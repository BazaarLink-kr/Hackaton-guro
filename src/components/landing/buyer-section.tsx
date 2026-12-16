import { FileText, Mail, MessagesSquare, UserPlus } from "lucide-react";
import Link from "next/link";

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

/** 바이어(일본 도소매·수입상)용 안내 — 일본어 */
export function BuyerSection() {
  return (
    <div lang="ja" className="flex flex-col gap-14">
      <section className="flex flex-col gap-5 pt-6 text-center sm:pt-10">
        <p className="text-sm font-medium text-violet-700 dark:text-violet-300">日本の卸売・小売・輸入商社の皆さまへ</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          韓国コスメのご提案を、
          <br />
          日本語で受け取れます
        </h1>
        <p className="mx-auto max-w-xl text-zinc-600 dark:text-zinc-400">
          ご担当者様の情報とご関心のカテゴリをご登録いただくと、BazaarLink が条件に合う韓国の販売者をご紹介し、商品提案をお届けします。
        </p>
        <div className="flex justify-center">
          <Link href="/welcome/register" className="rounded-lg bg-zinc-900 px-5 py-3 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200">
            担当者を登録する
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold tracking-tight">できること</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {CAN_DO.map((c) => (
            <div key={c.title} className="rounded-2xl border border-zinc-200 bg-panel p-5 dark:border-zinc-800">
              <c.icon className="mb-2 size-5 text-violet-600" aria-hidden />
              <h3 className="font-semibold">{c.title}</h3>
              <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold tracking-tight">料金</h2>
        <div className="rounded-2xl border border-zinc-200 bg-panel p-5 dark:border-zinc-800">
          <p className="font-semibold">バイヤー様のご利用は無料です</p>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">ご登録・ご提案の受け取りに費用はかかりません。</p>
        </div>
      </section>

      <section id="lead" className="flex scroll-mt-20 flex-col gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">ご担当者の登録</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">ご登録内容は BazaarLink が確認し、条件に合う販売者をご紹介する際に使用します。</p>
        </div>
        <Link href="/welcome/register" className="self-start rounded-lg bg-zinc-900 px-5 py-3 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200">
          ご担当者を登録する →
        </Link>
      </section>

      <section className="rounded-2xl border border-dashed border-zinc-300 p-5 dark:border-zinc-700">
        <div className="flex items-center gap-2">
          <UserPlus className="size-5 text-zinc-500" aria-hidden />
          <h2 className="font-semibold">バイヤー会員登録（準備中）</h2>
        </div>
        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          会社情報・希望商品・取引条件を登録して管理できるようになります。公開までは上のフォームからご登録ください。
        </p>
      </section>
    </div>
  );
}
