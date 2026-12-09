import { KEYWORD_TYPES, KEYWORD_TYPE_LABEL, categoryJa, type AssessmentInput } from "./types";
import { aggregateKeywords } from "./keywords";

export type ProposalText = { subject: string; body: string };

const nf = new Intl.NumberFormat("ja-JP");
const pct = (v: number) => `${v > 0 ? "+" : ""}${v}%`;

/** null/false 줄을 제거하고, 연속된 빈 줄을 1개로 정리 */
export function joinLines(lines: (string | null | false | undefined)[]): string {
  return lines
    .filter((l): l is string => typeof l === "string")
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** 내용이 있는 항목만 남긴 섹션. 항목이 없으면 섹션 전체 생략 */
export function section(title: string, items: (string | null | false | undefined)[]): string | null {
  const rows = items.filter((l): l is string => typeof l === "string" && l.length > 0);
  return rows.length ? [title, ...rows, ""].join("\n") : null;
}

/**
 * 일본 바이어 발송용 순수 텍스트 제안서.
 * 미입력 수치는 해당 줄을 생략하고(지어내지 않음), 발신자 미입력은 【】 플레이스홀더로 표시.
 */
export function generateJa(input: AssessmentInput): ProposalText {
  const { product: p, korea: k, japan, sender: s } = input;
  const kw = aggregateKeywords(input.keywords);
  const productName = p.nameJa || p.name;

  const hasKoreaData =
    k.oliveYoungRank !== null || k.reviewCount !== null || k.rating !== null || k.monthlySales !== null;

  const keywordLines = KEYWORD_TYPES.flatMap((t) =>
    input.keywords
      .filter((r) => r.type === t && r.monthlyVolume !== null)
      .map(
        (r) =>
          `　・${r.keyword}（${KEYWORD_TYPE_LABEL[t].ja}）：月間 約${nf.format(r.monthlyVolume!)}回` +
          (r.yoyChangePct !== null ? `（前年比 ${pct(r.yoyChangePct)}）` : ""),
      ),
  );

  const sourceLine =
    kw.sources.length || kw.latestCheckedAt
      ? `　※出典：${kw.sources.join("、") || "自社調べ"}${kw.latestCheckedAt ? `（${kw.latestCheckedAt}時点）` : ""}`
      : null;

  // 메리트: 입력 메모 + 실제 입력된 근거가 있을 때만 일반 효과 문구 추가
  const merits = [
    japan.buyerMeritNote,
    hasKoreaData && "韓国市場で需要が検証された製品による、ラインナップの強化",
    kw.withVolume > 0 && "日本国内で検索需要が確認されている成分・機能による集客",
    p.targetAge && `${p.targetAge}を中心とした新規顧客の取り込み`,
  ].filter((m): m is string => !!m);

  const body = joinLines([
    "ご担当者様",
    "",
    "突然のご連絡失礼いたします。",
    `${s.company || "【会社名】"}の${s.name || "【担当者名】"}と申します。`,
    "",
    `韓国で販売実績のある${categoryJa(p.category)}「${productName}」について、`,
    "日本市場における需要データとあわせてご紹介させていただきたく、ご連絡いたしました。",
    "",
    section("■ 製品概要", [
      `・製品名：${productName}${p.brand ? `（${p.brand}）` : ""}`,
      `・カテゴリ：${categoryJa(p.category)}`,
      `・主な機能：${p.keyFunctions}`,
      `・主要成分：${p.keyIngredients}`,
    ]),
    section("■ 日本市場での注目度・ターゲット", [
      p.targetAge && `・ターゲット：${p.targetAge}`,
      p.targetNeeds && `・ニーズ：${p.targetNeeds}`,
      japan.trendNote && `・${japan.trendNote}`,
    ]),
    section("■ 韓国での販売実績", [
      k.oliveYoungRank !== null &&
        `・オリーブヤング ランキング：${k.rankCategory ? `${k.rankCategory}部門 ` : ""}${k.oliveYoungRank}位`,
      k.reviewCount !== null && `・レビュー数：${nf.format(k.reviewCount)}件`,
      k.rating !== null && `・評価：★${k.rating}`,
      k.monthlySales !== null && `・月間販売数：約${nf.format(k.monthlySales)}個`,
      k.salesHistoryNote && `・${k.salesHistoryNote}`,
    ]),
    section(
      "■ 日本での検索需要",
      kw.withVolume > 0
        ? [
            `・関連キーワードの月間検索数：合計 約${nf.format(kw.totalVolume)}回`,
            ...keywordLines,
            kw.avgYoy !== null && `・前年比（平均）：${pct(kw.avgYoy)}`,
            sourceLine,
          ]
        : [],
    ),
    section(
      "■ お取り扱いのメリット",
      merits.map((m) => `・${m}`),
    ),
    "ご興味をお持ちいただけましたら、サンプルや詳細資料をお送りいたします。",
    "ご検討のほど、何卒よろしくお願い申し上げます。",
    "",
    "――――――――――――――――",
    s.company || "【会社名】",
    [s.title, s.name || "【担当者名】"].filter(Boolean).join(" "),
    `Email：${s.email || "【メールアドレス】"}`,
    s.phone && `TEL：${s.phone}`,
    s.website && `Web：${s.website}`,
    "――――――――――――――――",
  ]);

  return {
    subject: `【ご提案】韓国で実績のある${productName}のご紹介`,
    body,
  };
}

/** 일본어 초안에 남아 있는 한글 줄 (번역 필요 경고용) */
export function findHangulLines(text: string): string[] {
  return text.split("\n").filter((l) => /[가-힣]/.test(l));
}
